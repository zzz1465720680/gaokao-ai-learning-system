'use strict';
// 入口、元素命中、原生指针捕获与实际导出图片均在隔离的 Edge 档案内验证。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../..');

// 在课程实际答题框内重放相同轨迹。帧间隔用于同机比较，不能代表数位板的硬件延迟。
async function measureInkFrames() {
  const canvas = document.querySelector('.hw-canvas');
  const pad = HandwritingPad.getInstanceForElement(canvas);
  const b = canvas.getBoundingClientRect();
  const frame = () => new Promise(resolve=>requestAnimationFrame(resolve));
  let id=80;
  function send(type,x,y,points) {
    if (type==='down') id++;
    const event = new PointerEvent('pointer'+type, {
      clientX:b.left+x,clientY:b.top+y,pointerId:id,pointerType:'pen',isPrimary:true,
      button:type==='move'?-1:0,buttons:type==='up'?0:1,pressure:type==='up'?0:0.55,
      bubbles:true,cancelable:true
    });
    if (points) event.getCoalescedEvents=()=>points;
    canvas.dispatchEvent(event);
  }
  async function sweep(tool,y) {
    pad.setTool(tool);
    await frame(); await frame();
    send('down',4,y);
    const dt=[];
    let t=await frame();
    for(let i=1;i<=40;i++){
      send('move',4+i*21,y);
      const next=await frame();
      dt.push(next-t); t=next;
    }
    send('up',844,y);
    dt.sort((a,b)=>a-b);
    return {p95:+dt[38].toFixed(1),max:+dt[39].toFixed(1)};
  }
  const rows=[];
  for(const n of [40,400,800,800,400,40]){
    if(pad.hasInk()) pad.clear();
    pad.setTool('pen');
    await frame();
    for (let i=0;i<n;i++) {
      const x=26+i%40*20.8, y=17+Math.floor(i/40)*9;
      const samples=Array.from({length:20},(_,k)=>({
        clientX:b.left+x+k*0.82,clientY:b.top+y+5*Math.sin(k*0.32),
        pointerType:'pen',buttons:1,pressure:0.45+0.35*Math.sin(k/6)
      }));
      send('down',x,y);
      send('move',x+15.58,y+5*Math.sin(0.32*19),samples);
      send('up',x+15.58,y+5*Math.sin(0.32*19));
    }
    if (!canvas.isConnected || pad.getState().strokeCount!==n) throw Error('答题框已变更或准备的笔数不符');
    for (let i=0;i<23;i++) await frame();
    const pen=await sweep('pen',155), erase=await sweep('eraser',17);
    rows.push({n,pen,erase,remaining:pad.getState().strokeCount});
  }
  return rows;
}

(async () => {
  const browser = await chromium.launch({channel:'msedge', headless:true});
  try {
    const pg = await browser.newPage({viewport:{width:1440,height:920},serviceWorkers:'block',reducedMotion:'reduce'});
    const errors = [];
    pg.on('pageerror', err => errors.push(err.stack));
    let releaseFigures;
    const figures = new Promise(resolve=>{releaseFigures=resolve;});
    await pg.route('**/*', async route => {
      const u = new URL(route.request().url());
      const file = decodeURIComponent(u.pathname.slice(1)) || 'index.html';
      if (u.hostname !== 'gaokao.test' || !/^(?:index\.html$|(?:assets|js|css)\/)/.test(file) ||
          file.includes('..') || file.includes('\\') || !fs.existsSync(path.join(root,file))) return route.abort();
      if (file==='js/data/solidGeometryFigures.js') await figures;
      return route.fulfill({path:path.join(root,file)});
    });
    await pg.goto('https://gaokao.test/index.html');
    await pg.waitForFunction(() => window.App && App.current() === 'today' && window.StudyExperience && StudyFlow.plan());
    if (await pg.locator('.focus-welcome-skip').count()) await pg.locator('.focus-welcome-skip').click();
    const cdp = await pg.context().newCDPSession(pg);
    const event = (type,x,y,buttons,button) => cdp.send('Input.dispatchMouseEvent',{
      type,x,y,pointerType:'pen',buttons,button,force:buttons ? 0.6 : 0,clickCount:type==='mouseMoved'?0:1
    });
    const move = (x,y,b=0) => event('mouseMoved',x,y,b,'none');
    const down = (x,y,b=1) => event('mousePressed',x,y,b,b===2?'right':'left');
    const up = (x,y,b=1) => event('mouseReleased',x,y,0,b===2?'right':'left');
    const key = k => pg.keyboard.press(k);
    const pen=async()=>{
      if ((await state()).mode!=='annot-pen') await key('F8');
      assert.equal((await state()).mode,'annot-pen');
    };
    const rightTap=async(x,y)=>{
      await move(x,y);
      await down(x,y,2);
      await up(x,y,2);
    };
    const holdClear=async(k='F7')=>{
      await pg.keyboard.down(k);
      await pg.waitForTimeout(660);
      await pg.keyboard.up(k);
    };
    // CDP 的鼠标事件没有笔尾按钮，直接向实际命中节点投递标准笔尾指针事件。
    const tailAt=async(x,y,expected)=>{
      await move(x,y);
      const before=await state();
      for (const phase of ['down','up']) {
        await pg.evaluate(([cx,cy,phase])=>{
          const el=document.elementFromPoint(cx,cy);
          el.dispatchEvent(new PointerEvent('pointer'+phase,{
            pointerType:'pen',pointerId:471,isPrimary:true,button:5,buttons:phase==='down'?32:0,
            pressure:phase==='down'?0.8:0,clientX:cx,clientY:cy,bubbles:true,cancelable:true
          }));
        },[x,y,phase]);
        const after=await state();
        assert.deepEqual([after.page,after.pad,after.board],expected,'笔尾触碰立即擦除，抬起不重复擦除');
        assert.deepEqual([after.tool,after.mode],[before.tool,before.mode],'笔尾不改变常驻工具和滑屏状态');
      }
    };
    const frames = () => pg.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    async function stroke(x,y,dx,dy,hover=true,b=1) {
      if (hover) await move(x,y);
      await down(x,y,b);
      for (let i=1;i<=4;i++) await move(x+dx*i/4,y+dy*i/4,b);
      await up(x+dx,y+dy,b);
    }
    async function center(selector) {
      const node = pg.locator(selector).first();
      await node.waitFor();
      await node.evaluate(el => el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
      await frames();
      const b = await node.boundingBox();
      return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)];
    }
    const state = () => pg.evaluate(() => ({
      page:PageAnnotator.getStrokeCount(), board:Scratchpad.getState().strokeCount,
      pad:HandwritingPad.getInstanceForElement(document.querySelector('.hw-canvas'))?.getState().strokeCount,
      tool:InkSession.getBrush().tool, mode:InkSession.getNavMode()
    }));
    async function open(subject,kid) {
      await pg.evaluate(([s,k]) => {
        LearningUI.openCourse(s,k);
        if (!document.body.classList.contains('focus-mode-active')) FocusMode.enter({fullscreen:false});
        window.scrollTo(0,0);
      },[subject,kid]);
      await pg.locator('canvas.hw-canvas').first().waitFor();
      await pg.evaluate(() => document.fonts.ready.then(() => true));
      await frames();
    }
    await open('math','MATH-LOGIC-0005');
    // 延迟非阻塞资源，确保首笔尚未抬起时恰好收到加载完成的回调。
    const [cx,cy] = await center('.hw-canvas');
    await pg.evaluate(()=>{
      window.firstCanvas=document.querySelector('.hw-canvas');
      if (LazyData.isReadyForPage(App.current())) throw Error('应有延迟加载中的资源');
    });
    await move(cx-45,cy);
    assert.equal((await state()).mode,'scroll','初进课堂必须可滑动');
    await key('F8');
    await down(cx-45,cy);
    await move(cx,cy,1);
    releaseFigures();
    await pg.waitForFunction(()=>LazyData.isReadyForPage(App.current()));
    await frames();
    assert.ok(await pg.evaluate(()=>firstCanvas.isConnected),'首笔写到一半，后台加载完成不能重建答题框');
    await move(cx+45,cy,1);
    await up(cx+45,cy);
    assert.equal((await state()).pad,1);
    await key('Control+z');
    assert.equal((await state()).pad,0,'资源加载后首笔仍能正常撤销');
    await pg.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await frames();
    await key('F8');
    assert.equal((await state()).mode,'scroll');
    // 长按、系统重复键和抬笔都不可退出画笔，松开后继续写。
    await move(550,520);
    await pg.keyboard.down('F8');
    await pg.waitForTimeout(630);
    await pg.keyboard.down('F8');
    assert.equal((await state()).mode,'annot-pen');
    await down(550,520);
    await move(580,520,1);
    await move(610,520,1);
    await up(640,520);
    await stroke(550,565,90,0);
    await pg.keyboard.up('F8');
    assert.deepEqual([(await state()).mode,(await state()).page],['annot-pen',2]);
    assert.equal(await pg.locator('#scratchpadEraserRing:visible,.scratchpad-eraser-ring:visible').count(),0,'下键不显示橡皮光圈');
    assert.equal(await pg.evaluate(()=>getSelection().toString()),'','正常书写不能拖选到讲义文字');
    await frames();
    const spans = await pg.evaluate(() => {
      const rs = [...document.querySelectorAll('.scratchpad-annot-svg path, #scratchpadAnnotSvg path')].map(n=>n.getBoundingClientRect());
      return [520,565].map(y=>{
        const row=rs.filter(b=>Math.abs(b.y+b.height/2-y)<3);
        return [Math.round(Math.min(...row.map(b=>b.left))),Math.round(Math.max(...row.map(b=>b.right)))];
      });
    });
    assert.deepEqual(spans,[[550,640],[550,640]],'连续批注不能截断首尾');
    await key('F8');
    await pg.keyboard.down('F7');
    await down(580,520);
    assert.deepEqual([(await state()).mode,(await state()).page],['annot-eraser',1],'滑动时上键未松就落笔，第一点就擦掉讲义笔迹');
    await pg.keyboard.up('F7');
    await up(580,520);
    await key('Control+z');
    assert.equal((await state()).page,2);
    await key('F8');
    await key('Control+z');
    await key('Control+z');
    assert.equal((await state()).page,0);
    const [x,y] = await center('.hw-canvas');
    // 侧键轻按恰好压在笔迹上也只能切换工具，不能先把这一笔擦掉。
    await stroke(x-45,y,90,0);
    await rightTap(x,y);
    assert.deepEqual([(await state()).mode,(await state()).pad],['scroll',1],'同一侧键关闭画笔，不能误擦');
    const oldY=await pg.evaluate(()=>scrollY);
    await stroke(x,y+35,0,-72);
    await frames();
    assert.ok(await pg.evaluate(y0=>scrollY>y0+15,oldY),'手写框内可向上拖动课堂');
    assert.equal((await state()).pad,1,'滑动时不能写字或擦除');
    await center('.hw-canvas');
    await rightTap(x,y);
    assert.equal((await state()).mode,'annot-pen');
    await key('Alt+t');
    assert.equal((await state()).tool,'line');
    await key('Alt+e');
    assert.equal((await state()).mode,'annot-eraser');
    await key('F8');
    assert.deepEqual([(await state()).mode,(await state()).tool],['annot-pen','pen'],'换键从橡皮直接回钢笔');
    await pg.keyboard.down('F7');
    await key('F8');
    await pg.keyboard.up('F7');
    assert.equal((await state()).mode,'annot-pen','上键后紧接下键，必须按按下顺序落到画笔');
    await stroke(x,y-30,0,60,true,2);
    assert.deepEqual([(await state()).mode,(await state()).pad],['scroll',1],'右键拖动不再临时擦除');
    await pg.keyboard.down('F7');
    await stroke(x,y-30,0,60);
    await pg.keyboard.up('F7');
    assert.deepEqual([(await state()).mode,(await state()).pad],['annot-eraser',0],'上键进入橡皮，落笔擦除');
    await key('Control+z');
    assert.equal((await state()).pad,1);
    await pg.mouse.click(x,y);
    assert.equal((await state()).pad,0,'驱动按鼠标上报笔尖时，上键选择的橡皮也应生效');
    await rightTap(x,y-230);
    assert.equal((await state()).mode,'annot-pen','切回讲义保持橡皮，下键直切画笔');
    await rightTap(x,y-230);
    assert.equal((await state()).mode,'scroll');
    await key('F7');
    await stroke(x,y-230,70,0,true,2);
    assert.deepEqual([(await state()).mode,(await state()).page],['annot-pen',0],'侧键只切画笔，不能产生临时单笔');
    await stroke(x,y-230,70,0);
    await tailAt(x+35,y-230,[0,0,0]);
    await down(x,y-230,2);
    await up(x+70,y-230,2);
    assert.deepEqual([(await state()).page,(await state()).mode],[0,'scroll'],'没有中间采样也只切一次');
    await key('F8');
    await stroke(x-45,y,90,0);
    await key('Alt+t');
    await tailAt(x,y,[0,0,0]);
    await key('F7');
    await key('F7');
    assert.equal((await state()).mode,'scroll');
    await key('Alt+d');
    assert.equal(await pg.evaluate(()=>DoubtAnnotator.isCaptureMode()),true,'K1 启动截图');
    await key('F6');
    assert.equal(await pg.evaluate(()=>DoubtAnnotator.isCaptureMode()),false,'F6 关闭截图');
    await key('Alt+a');
    assert.deepEqual(await pg.evaluate(()=>[StudyAssist.isOpen(),InkSession.isAnnotBarOpen()]),[true,false],'K2 只打开问 AI');
    await key('Alt+s');
    assert.deepEqual(await pg.evaluate(()=>[StudyAssist.isOpen(),Scratchpad.isOpen()]),[false,true],'K8 可从问 AI 切入草稿纸');
    await key('Alt+s');
    await key('Alt+a');
    await key('Alt+a');
    await key('Alt+Shift+a');
    assert.deepEqual(await pg.evaluate(()=>[StudyAssist.isOpen(),InkSession.isAnnotBarOpen()]),[false,true],'完整批注条使用 Alt+Shift+A');
    await key('Alt+Shift+a');
    const [ox,oy]=await center('.answer-option');
    assert.ok(await pg.locator('.answer-option input[type=radio]:enabled').count(),'选项防误选需要有可操作的单选框');
    await pg.keyboard.down('F9');
    assert.equal((await state()).mode,'lookup-select');
    await move(ox,oy);
    await down(ox,oy);
    await up(ox,oy);
    await pg.keyboard.up('F9');
    assert.equal(await pg.locator('.answer-option input:checked').count(),0,'K5 查词不得误选答案');
    await center('.hw-canvas');
    await frames();
    console.log('通过：上下侧键、笔尾、框选、伴读、完整批注条、选项查词');
    await move(x,y-230);
    await key('F8');
    assert.equal((await state()).mode,'annot-pen');
    await down(x,y-230);
    await move(x+70,y-230,1);
    await key('Control+z');
    await up(x+70,y-230);
    assert.equal((await state()).page,0,'批注未抬笔撤销不能留下一笔');
    await key('Control+y');
    assert.equal((await state()).page,1);
    await key('Control+z');
    await stroke(x,y,80,0,false);
    assert.equal((await state()).pad,1,'开着批注、无悬停直接落入手写框不可丢首笔');
    await move(x,y);
    await stroke(x,y-230,80,0,false);
    assert.equal((await state()).page,1,'无悬停返回讲义也能落笔');
    await move(x,y-230);
    await key('F7');
    await stroke(x+40,y-265,0,70);
    assert.equal((await state()).page,0);
    assert.equal((await state()).pad,1);
    await key('F8');
    await stroke(x,y+55,80,0);
    await move(x+35,y-32);
    await key('F7');
    await down(x+35,y-32);
    await move(x+35,y+5,1);
    await key('F7');
    await move(x+35,y+60,1);
    await up(x+35,y+60);
    assert.deepEqual([(await state()).mode,(await state()).pad],['scroll',1],'关橡皮立刻回到滑动，不能继续擦或写');
    await key('F7');
    await stroke(x+35,y+30,0,45);
    assert.equal((await state()).pad,0);
    await key('F8');

    // 穿过相邻笔迹的局部擦除应与只画保留笔迹时一致，不能留下断线、残墨或擦掉格线。
    const staticImage = () => pg.evaluate(() => document.querySelector('.hw-canvas-static').toDataURL());
    await stroke(x,y-45,0,90);
    const kept = await staticImage();
    await stroke(x-95,y,190,0);
    await pg.keyboard.down('F7');
    await stroke(x-75,y-30,0,60);
    await pg.keyboard.up('F7');
    assert.equal((await state()).mode,'annot-eraser','画笔换橡皮，先落笔再松键不能误写或切两次');
    await key('F8');
    assert.equal((await state()).pad,1);
    assert.ok((await staticImage())===kept,'擦除后交叉区域和底纸应完整还原');
    await key('Control+z');
    await key('Control+z');
    await key('Control+z');
    assert.equal((await state()).pad,0);
    await stroke(x+130,y-35,0,70);
    const tip = () => pg.evaluate(() => {
      const c = document.querySelector('.hw-canvas'), r = c.getBoundingClientRect();
      const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let end = -1;
      for (let i=3;i<data.length;i+=4) if (data[i]>100) end=Math.max(end,(i-3)/4%c.width);
      return end<0 ? -1 : Math.round(r.left+(end+1)*r.width/c.width);
    });
    await move(x-100,y);
    await down(x-100,y);
    await move(x-20,y,1);
    await move(x+20,y,1);
    await frames();
    assert.ok(Math.abs((await tip())-(x+20))<=4,'未抬笔时活层应达到最新采样点');
    await key('F7');
    await move(x+110,y,1);
    await move(x+150,y,1);
    await up(x+150,y);
    assert.equal((await state()).pad,1,'笔中换擦保留已落墨的笔画，并能擦掉右边那笔');
    await stroke(x+130,y-35,0,70);
    assert.equal((await state()).pad,1,'切换后的移动不可继续出墨');
    await key('F8');
    await key('Control+z');
    assert.equal((await state()).pad,2,'一次撤销只恢复切换后擦除的那一笔');
    await key('Control+z');
    await key('Control+z');
    assert.equal((await state()).pad,0);
    await down(x-80,y);
    await move(x+80,y,1);
    await key('Control+z');
    await up(x+80,y);
    assert.equal((await state()).pad,0,'按住笔撤销后不重复收笔');
    await key('Control+y');
    assert.equal((await state()).pad,1,'按住笔撤销可以重做');
    await key('Control+z');
    await down(x-60,y);
    await move(x,y,1);
    await key('Alt+s');
    await up(x,y);
    assert.equal((await state()).pad,1,'打开草稿纸之前必须按原答题框坐标收笔');
    const [a,b] = await center('#scratchpadCanvas');
    await move(a,b);
    await down(a,b);
    await move(a+60,b,1);
    await key('Control+z');
    await up(a+60,b);
    assert.equal((await state()).board,0,'草稿纸未抬笔就撤销不能留下笔迹');
    await key('Control+y');
    assert.equal((await state()).board,1);
    await key('Control+z');
    await down(a,b);
    await move(a+50,b,1);
    await key('Alt+n');
    await up(a+50,b);
    assert.deepEqual(await pg.evaluate(()=>[Scratchpad.getState().pageIndex,Scratchpad.getState().strokeCount]),[1,0],
      '翻页不能把未完成的一笔记到新草稿页');
    await pg.evaluate(()=>Scratchpad.goPage(0));
    assert.equal((await state()).board,1);
    await key('Alt+n');
    assert.deepEqual(await pg.evaluate(()=>[Scratchpad.getState().pageIndex,Scratchpad.getState().pageCount]),[2,3],
      'K4 在已有下一页时也必须新建空白页');
    await pg.evaluate(()=>Scratchpad.goPage(0));
    await key('Control+z');
    await stroke(a-50,b,100,0);
    await rightTap(a,b);
    assert.deepEqual([(await state()).mode,(await state()).board],['scroll',1]);
    await rightTap(a,b);
    assert.equal((await state()).mode,'annot-pen');
    await tailAt(a,b,[0,1,0]);
    await stroke(a-50,b,100,0);
    assert.equal((await state()).board,1);
    await move(a,b-50);
    await pg.keyboard.down('F7');
    await stroke(a,b-50,0,100);
    await pg.keyboard.up('F7');
    assert.equal((await state()).board,0,'草稿纸上键整划擦除');
    await key('F7');
    assert.equal((await state()).mode,'scroll');
    const oldView=await pg.evaluate(()=>Scratchpad.getState().view.y);
    await stroke(a,b,0,-90);
    assert.ok(await pg.evaluate(y0=>Scratchpad.getState().view.y>y0+20,oldView),'关闭橡皮后草稿纸可自由平移');
    assert.equal((await state()).board,0);
    await stroke(a,b-90,0,90);
    await key('F8');
    await key('Control+z');
    assert.equal((await state()).board,1);
    await key('Control+y');
    assert.equal((await state()).board,0);
    await stroke(a-50,b,100,0);
    await move(a-50,b+60);
    await down(a-50,b+60);
    await move(a+20,b+60,1);
    await key('F7');
    await move(a+20,b+25,1);
    await move(a+20,b-25,1);
    await up(a+20,b-25);
    assert.equal((await state()).board,1,'草稿纸笔中切换橡皮应立即生效');
    await key('F8');
    await down(a,b+35);
    await move(a+65,b+35,1);
    await key('Alt+s');
    await up(a+65,b+35);
    assert.equal((await state()).board,2,'收起草稿纸也应收好最后一笔');
    await stroke(x,y,80,0,false);
    assert.deepEqual([(await state()).pad,(await state()).board],[2,2],'收起草稿纸后落笔只写到答案');
    // 让三区同时保持打开，直接从板面移笔，不在下一块区域先悬停。
    await move(x,y-230);
    await key('Alt+s');
    await frames();
    const [bx,by]=await center('#scratchpadCanvas');
    const [hx,hy]=await center('.hw-canvas');
    const allCounts=async()=>{
      const current=await state();
      return [current.page,current.pad,current.board];
    };
    assert.equal((await state()).mode,'annot-pen');
    await stroke(bx-40,by,80,0,false);
    assert.deepEqual(await allCounts(),[0,2,3],'从讲义直接落到草稿纸');
    await stroke(hx-40,hy,80,0,false);
    assert.deepEqual(await allCounts(),[0,3,3],'从草稿纸直接落到答案');
    await stroke(hx-40,hy-230,80,0,false);
    assert.deepEqual(await allCounts(),[1,3,3],'从答案直接回到批注');
    await move(bx,by);
    await key('F7');
    assert.deepEqual(await pg.evaluate(()=>[InkSession.getNavMode(),document.querySelector('.hw-canvas').classList.contains('is-eraser'),
      document.querySelector('#scratchpadCanvas').classList.contains('is-eraser')]),['annot-eraser',true,true],'三区共同切橡皮');
    // 三区（批注 / 答题纸 / 草稿纸）统一橡皮光圈尺寸（eraserRadius*2）与统一光标
    const ringInfo = async (px, py, sel) => {
      await move(px, py); await frames();
      return pg.evaluate(([s]) => {
        const ring = document.getElementById('scratchpadEraserRing');
        const r = ring ? ring.getBoundingClientRect() : null;
        const el = document.querySelector(s);
        return { visible: !!(ring && !ring.hidden), w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, cursor: el ? getComputedStyle(el).cursor : '' };
      }, [sel]);
    };
    const rAnnot = await ringInfo(hx, hy - 230, '#scratchpadAnnotCanvas');
    const rPad = await ringInfo(hx, hy, '.hw-canvas');
    const rBoard = await ringInfo(bx, by, '#scratchpadCanvas');
    assert.deepEqual([rAnnot, rPad, rBoard], [
      { visible: true, w: 28, h: 28, cursor: 'crosshair' },
      { visible: true, w: 28, h: 28, cursor: 'crosshair' },
      { visible: true, w: 28, h: 28, cursor: 'crosshair' }
    ], '批注、答题纸与草稿纸的橡皮光圈范围与光标必须完全一致');
    await pg.evaluate(() => InkSession.setBrush({ eraserRadius: 20 }));
    await frames();
    assert.deepEqual(await ringInfo(hx, hy, '.hw-canvas'), { visible: true, w: 40, h: 40, cursor: 'crosshair' }, '调大橡皮半径后光圈应实时等比放大');
    await pg.evaluate(() => InkSession.setBrush({ eraserRadius: 6 }));
    await frames();
    assert.deepEqual(await ringInfo(hx, hy - 230, '#scratchpadAnnotCanvas'), { visible: true, w: 12, h: 12, cursor: 'crosshair' }, '最小 6px 橡皮半径在批注区也应精确显示为 12×12px');
    assert.deepEqual(await ringInfo(hx, hy, '.hw-canvas'), { visible: true, w: 12, h: 12, cursor: 'crosshair' }, '最小 6px 橡皮半径在答题纸应与批注区一致');
    await pg.evaluate(() => { window.dispatchEvent(new Event('blur')); });
    await frames();
    assert.equal(await pg.evaluate(() => document.getElementById('scratchpadEraserRing').hidden), true, '窗口失焦时应立即隐藏橡皮光圈');
    await pg.evaluate(() => InkSession.setBrush({ eraserRadius: 14 }));
    await frames();

    // 连续不抬笔跨区擦除：批注 -> 答题纸 -> 草稿纸，以及反向与空区起笔
    await key('F8');
    await pg.evaluate(() => {
      PageAnnotator.clearCurrentPage({ silent: true });
      HandwritingPad.getInstanceForElement(document.querySelector('.hw-canvas')).clear();
      Scratchpad.clearPage();
    });
    await frames();
    const padRootBox = await pg.locator('.hw-pad-root').first().boundingBox();
    const stemY = Math.round(padRootBox.y - 36);
    await stroke(hx - 40, stemY, 80, 0);
    await stroke(hx - 40, hy, 80, 0);
    await stroke(bx - 40, by, 80, 0);
    assert.deepEqual(await allCounts(), [1, 1, 1]);
    await key('F7');
    // 命中范围一致性验证：18px（> 14px）两边都不得擦掉，13px（< 14px）两边都命中
    await stroke(hx - 20, stemY - 18, 40, 0);
    await stroke(hx - 20, hy - 18, 40, 0);
    assert.deepEqual(await allCounts(), [1, 1, 1], '超出 14px 半径时批注与答题纸均不应误擦');
    // 13px 边缘双向一致命中后立即撤回，确保两区实际有效擦除半径一致
    await stroke(hx - 20, stemY - 13, 40, 0);
    await stroke(hx - 20, hy - 13, 40, 0);
    assert.deepEqual(await allCounts(), [0, 0, 1], '13px 半径内批注与答题纸应同步命中');
    await move(hx, hy); await key('Control+z');
    await move(hx, stemY); await key('Control+z');
    assert.deepEqual(await allCounts(), [1, 1, 1]);
    // 悬停到答题工具栏按钮应隐藏橡皮光圈，回到画布立即恢复
    const headBtnBox = await pg.locator('.hw-pad-root .hw-head-bar button').first().boundingBox();
    const headBtnX = Math.round(headBtnBox.x + headBtnBox.width / 2), headBtnY = Math.round(headBtnBox.y + headBtnBox.height / 2);
    await move(headBtnX, headBtnY);
    await frames();
    assert.equal(await pg.evaluate(() => document.getElementById('scratchpadEraserRing').hidden), true, '悬停工具按钮时应隐藏橡皮光圈');
    // 单次连续拖动：批注(stemY) -> 答题纸(hy) 不抬笔一次擦除，抬笔后留在答题纸应由答题纸接管光圈并在移到按钮时立刻隐藏
    await move(hx, stemY - 25);
    await down(hx, stemY - 25);
    for (let i = 1; i <= 10; i++) await move(hx, Math.round(stemY - 25 + ((hy + 25 - (stemY - 25)) * i / 10)), 1);
    await up(hx, hy + 25);
    await frames();
    assert.deepEqual(await allCounts(), [0, 0, 1], '从批注处不断笔擦到答题部分应连贯擦除两区');
    assert.equal(await pg.evaluate(() => document.getElementById('scratchpadEraserRing').hidden), false, '在答题纸上抬笔后橡皮光圈应保持可见');
    await move(headBtnX, headBtnY);
    await frames();
    assert.equal(await pg.evaluate(() => document.getElementById('scratchpadEraserRing').hidden), true, '跨区抬笔后从答题纸移到按钮上光圈不得卡住残留');
    // 独立撤销：各区各自进撤销栈
    await move(hx, hy); await key('Control+z');
    await move(hx, stemY); await key('Control+z');
    assert.deepEqual(await allCounts(), [1, 1, 1], '跨区连擦后两区可各自独立撤销');
    // 拖擦结束在工具按钮上抬笔：光圈应立即隐藏，不残留在按钮上方
    await move(hx, stemY - 25);
    await down(hx, stemY - 25);
    await move(hx, stemY + 10, 1);
    await move(headBtnX, headBtnY, 1);
    await up(headBtnX, headBtnY);
    await frames();
    assert.equal(await pg.evaluate(() => document.getElementById('scratchpadEraserRing').hidden), true, '在工具栏按钮处抬笔后应立即隐藏橡皮光圈');
    await move(hx, stemY); await key('Control+z');
    assert.deepEqual(await allCounts(), [1, 1, 1]);
    // 从答题头部非按钮空白缝隙起笔往下拖进答题纸：不得被 .hw-pad-root 外壳拦截断连
    const headBarBox = await pg.locator('.hw-pad-root .hw-head-bar').first().boundingBox();
    const gapX = Math.round(headBarBox.x + 8), gapY = Math.round(headBarBox.y + headBarBox.height / 2);
    const gapIsButton = await pg.evaluate(([gx, gy]) => {
      const list = document.elementsFromPoint(gx, gy) || [];
      return list.some(el => el && el.closest && el.closest('button, input, a[href], select'));
    }, [gapX, gapY]);
    if (!gapIsButton) {
      await move(gapX, gapY);
      await down(gapX, gapY);
      await move(hx, hy, 1);
      await up(hx, hy);
      await frames();
      assert.deepEqual(await allCounts(), [1, 0, 1], '从答题区顶部非按钮空白处起笔拖入答题纸应连贯擦除');
      await move(hx, hy); await key('Control+z');
      assert.deepEqual(await allCounts(), [1, 1, 1]);
    }
    // 反向单次连续拖动：答题纸(hy) -> 批注(stemY) 直接连擦
    await move(hx, hy + 25);
    await down(hx, hy + 25);
    for (let i = 1; i <= 10; i++) await move(hx, Math.round(hy + 25 - ((hy + 25 - (stemY - 25)) * i / 10)), 1);
    await up(hx, stemY - 25);
    await frames();
    assert.deepEqual(await allCounts(), [0, 0, 1], '从答题部分不断笔向上擦回批注处也应连贯擦除两区');
    // 空批注起笔连擦到有笔迹的答题纸
    await move(hx, hy); await key('Control+z');
    assert.deepEqual(await allCounts(), [0, 1, 1]);
    await move(hx, stemY - 10);
    await down(hx, stemY - 10);
    await move(hx, hy + 20, 1);
    await up(hx, hy + 20);
    await frames();
    assert.deepEqual(await allCounts(), [0, 0, 1], '批注区为空时起笔连拖进答题纸也应正常擦除');
    // 恢复批注与答题纸笔迹，再测三区连穿：草稿纸 -> 答题纸 -> 批注
    await move(hx, hy); await key('Control+z');
    await move(hx, stemY); await key('Control+z');
    assert.deepEqual(await allCounts(), [1, 1, 1]);
    await move(bx, by - 25);
    await down(bx, by - 25);
    await move(bx, by + 20, 1);
    await move(hx, hy, 1);
    await move(hx, stemY - 20, 1);
    await up(hx, stemY - 20);
    await frames();
    assert.deepEqual(await allCounts(), [0, 0, 0], '草稿纸 -> 答题纸 -> 批注应三区连贯擦除');
    // 物理笔尾在滑屏态也能双向跨批注与答题纸连续擦除
    await key('F8');
    await stroke(hx - 40, stemY, 80, 0);
    await stroke(hx - 40, hy, 80, 0);
    await key('F8');
    assert.equal((await state()).mode, 'scroll');
    const tailDrag = (px, y0, y1) => pg.evaluate(([x0, sy0, sy1]) => {
      const el = document.elementFromPoint(x0, sy0);
      const mk = (type, cy, btns) => new PointerEvent('pointer' + type, {
        pointerType: 'pen', pointerId: 499, isPrimary: true, button: type === 'move' ? -1 : 5,
        buttons: btns, pressure: btns ? 0.8 : 0, clientX: x0, clientY: cy, bubbles: true, cancelable: true
      });
      el.dispatchEvent(mk('down', sy0, 32));
      for (let i = 1; i <= 8; i++) el.dispatchEvent(mk('move', Math.round(sy0 + (sy1 - sy0) * i / 8), 32));
      el.dispatchEvent(mk('up', sy1, 0));
    }, [px, y0, y1]);
    await tailDrag(hx, stemY - 25, hy + 25);
    await frames();
    assert.deepEqual([(await state()).mode, (await state()).page, (await state()).pad], ['scroll', 0, 0], '滑屏态物理笔尾从批注连擦到答题纸应同步擦除且保持滑屏');
    await move(hx, hy); await key('Control+z');
    await move(hx, stemY); await key('Control+z');
    assert.deepEqual([(await state()).page, (await state()).pad], [1, 1]);
    await tailDrag(hx, hy + 25, stemY - 25);
    await frames();
    assert.deepEqual([(await state()).mode, (await state()).page, (await state()).pad], ['scroll', 0, 0], '滑屏态物理笔尾从答题纸连擦回批注也应同步擦除且保持滑屏');
    // 恢复前面步骤预期的三区笔数供后续长按清空与撤销校验
    await key('F8');
    await stroke(hx - 40, hy - 230, 80, 0);
    await stroke(hx - 40, hy - 20, 80, 0);
    await stroke(hx - 40, hy, 80, 0);
    await stroke(hx - 40, hy + 20, 80, 0);
    await stroke(bx - 40, by - 20, 80, 0);
    await stroke(bx - 40, by, 80, 0);
    await stroke(bx - 40, by + 20, 80, 0);
    await move(bx, by);
    await pg.keyboard.down('Alt');
    await holdClear('e');
    await pg.keyboard.up('Alt');
    assert.deepEqual(await allCounts(),[1,3,0],'Alt+E 长按只清草稿纸');
    await key('Control+z');
    assert.deepEqual(await allCounts(),[1,3,3],'K6 只恢复草稿纸');
    await move(hx,hy-230);
    await key('Control+z');
    assert.deepEqual(await allCounts(),[0,3,3],'三区同时打开时只撤销指向区');
    await key('F8');
    await key('Alt+s');
    await frames();
    console.log('通过：延迟加载、跨区首笔、笔尖、临时擦、交叉线还原、翻页和未抬笔切换');

    if (process.env.INK_BENCHMARK==='1') {
      await center('.hw-canvas');
      const rows=await pg.evaluate(measureInkFrames);
      assert.deepEqual(rows.map(r=>r.remaining),[1,281,681,681,281,1],'同一擦除轨迹的剩余笔数应稳定');
      console.log('书写与擦除帧间隔（毫秒）',JSON.stringify(rows));
      await pg.evaluate(()=>InkSession.setTool('pen'));
    }

    await open('math','MATH-ALG-0002');
    const [qx,qy]=await center('.hw-canvas');
    await move(qx,qy-230);
    await pen();
    await stroke(qx-35,qy-230,70,0);
    assert.equal((await state()).page,1,'打开双栏前保留一笔原页批注');
    async function tapControl(selector) {
      const [entryX,entryY]=await center(selector);
      await move(entryX,entryY);
      await down(entryX,entryY);
      await up(entryX,entryY);
    }
    await tapControl('.hw-dual-trigger');
    await frames();
    const columns=pg.locator('.hw-dual-overlay .hw-canvas');
    assert.equal(await columns.count(),2);
    const stem=await pg.locator('.hw-dual-overlay .hw-dual-stem').first().boundingBox();
    const sx=Math.round(stem.x+stem.width/2), sy=Math.round(stem.y+stem.height/2);
    await stroke(sx-32,sy,64,0);
    assert.equal((await state()).page,2,'双栏题干常驻画笔');
    await holdClear();
    assert.equal((await state()).page,1,'题干长按清屏不能清掉底下的整页批注');
    await key('Control+z');
    assert.equal((await state()).page,2,'双栏题干清屏可单独撤销');
    await key('Control+z');
    await key('Control+z');
    assert.equal((await state()).page,1,'双栏题干没有可撤操作时不能改到底下的原页');
    const left=await columns.first().boundingBox(), right=await columns.nth(1).boundingBox();
    const leftX=Math.round(left.x+left.width/2), rightX=Math.round(right.x+right.width/2);
    const leftY=Math.round(left.y+70), rightY=Math.round(right.y+70);
    const dualCounts=()=>pg.evaluate(()=>{
      const pad=HandwritingPad.getActiveDualInstance();
      pad.flushDraft(true);
      const rec=HandwritingPad.getRecordSync('draft:'+pad.draftKey);
      return rec ? rec.blanks.map(item=>item.strokes.length) : [0,0];
    });
    await stroke(leftX-40,leftY,80,0);
    await stroke(rightX-40,rightY,80,0,false);
    // 双栏滚屏裁剪防误擦：左答卷向下滚动使顶部笔迹滚出视口，在上方题干擦拭不得误擦已滚走的答卷笔迹
    await pg.evaluate(() => {
      const sc = document.querySelector('.hw-dual-col-write.is-col1 .hw-dual-col-scroll');
      if (sc) sc.scrollTop = 180;
    });
    await frames();
    await key('F7');
    await stroke(sx - 30, sy, 60, 0);
    assert.deepEqual(await dualCounts(), [1, 1], '双栏题干擦拭不得误擦下方滚动区已滚出视口的答卷笔迹');
    await pg.evaluate(() => {
      const sc = document.querySelector('.hw-dual-col-write.is-col1 .hw-dual-col-scroll');
      if (sc) sc.scrollTop = 0;
    });
    await frames();
    await key('F8');
    // 双栏连续跨区擦除：左题干批注 -> 答卷① -> 答卷② 一笔连擦，并验证独立撤销
    await stroke(sx-32,sy,64,0);
    assert.equal((await state()).page, 2);
    await key('F7');
    await move(sx, sy - 20);
    await down(sx, sy - 20);
    await move(sx, sy + 20, 1);
    await move(leftX, leftY, 1);
    await move(rightX, rightY, 1);
    await up(rightX, rightY);
    await frames();
    assert.deepEqual([(await state()).page, ...(await dualCounts())], [1, 0, 0], '双栏模式从题干批注连擦到答卷①与答卷②应一气呵成且不误擦原页底图');
    await move(leftX, leftY); await key('Control+z');
    await move(rightX, rightY); await key('Control+z');
    await key('F8');
    assert.deepEqual(await dualCounts(), [1, 1], '双栏连擦后左右两栏各自可恢复');
    await move(leftX,leftY);
    await key('Control+z');
    assert.deepEqual(await dualCounts(),[0,1],'双栏撤销只影响笔尖所在栏');
    await key('Control+y');
    await holdClear('F7');
    assert.deepEqual(await dualCounts(),[0,1],'笔上键只清左栏');
    await key('Control+z');
    assert.deepEqual(await dualCounts(),[1,1]);
    await key('Control+y');
    await move(rightX,rightY+35);
    await down(rightX,rightY+35);
    await move(rightX+65,rightY+35,1);
    await key('Escape');
    assert.equal((await state()).mode,'scroll','第一次退出画笔，未抬笔的线条应提交');
    assert.equal(await columns.count(),2);
    await key('Escape');
    await up(rightX+65,rightY+35);
    await frames();
    assert.equal(await columns.count(),0);
    assert.equal(await pg.evaluate(()=>HandwritingPad.getInstanceForElement(
      document.querySelector('.hw-dual-trigger')).getState().strokeCount),2,'收起双栏保留第二栏未抬笔的笔迹');
    console.log('通过：双栏独立撤销和书写中收起');

    await open('biology','BIO-CELL-0001');
    const [u,v] = await center('.is-multi-grid .hw-canvas');
    const second = await pg.locator('.is-multi-grid .hw-canvas').nth(1).boundingBox();
    const p = Math.round(second.x+second.width/2), q = Math.round(second.y+second.height/2);
    await pen();
    await stroke(u-60,v-12,70,0);
    await stroke(u-60,v+10,70,0);
    await stroke(p-60,q-10,70,0);
    // 多空连续跨空擦除：第一空 -> 第二空 不断笔擦除，并验证可撤销
    await key('F7');
    await move(u - 25, v + 10);
    await down(u - 25, v + 10);
    await move(p - 25, q - 10, 1);
    await up(p - 25, q - 10);
    await frames();
    assert.deepEqual(await pg.evaluate(() => {
      const pad = HandwritingPad.getInstanceForElement(document.querySelector('.is-multi-grid .hw-canvas'));
      pad.flushDraft(true);
      return HandwritingPad.getRecordSync('draft:' + pad.draftKey).blanks.map(slot => slot.strokes.length);
    }), [1, 0], '多空题从第一空不断笔滑到第二空应连贯擦除');
    await move(u, v); await key('Control+z');
    await move(p, q); await key('Control+z');
    await key('F8');
    await move(u,v);
    await key('Control+z');
    const counts = () => pg.evaluate(() => {
      const pad = HandwritingPad.getInstanceForElement(document.querySelector('.is-multi-grid .hw-canvas'));
      pad.flushDraft(true);
      return HandwritingPad.getRecordSync('draft:'+pad.draftKey).blanks.map(slot => slot.strokes.length);
    });
    assert.deepEqual(await counts(),[1,1],'悬停第一空只撤第一空');
    await key('Control+y');
    await pg.keyboard.down('F7');
    await move(p,q);
    await pg.waitForTimeout(660);
    await pg.keyboard.up('F7');
    assert.deepEqual(await counts(),[2,1],'跨空移动时取消清空，不能误清任何一空');
    await move(u,v);
    await holdClear();
    assert.deepEqual(await counts(),[0,1],'长按只清笔尖下的一空');
    await key('Control+z');
    assert.deepEqual(await counts(),[2,1]);
    await pg.locator('.is-multi-grid').first().evaluate(el=>HandwritingPad.getInstanceForElement(el.querySelector('canvas')).clear());
    await key('Control+z');
    assert.deepEqual(await counts(),[2,1],'整题清空应一次恢复所有空');
    await key('Control+y');
    assert.equal((await state()).pad,0);
    await key('Control+z');
    assert.deepEqual(await counts(),[2,1]);
    console.log('通过：多空独立撤销、整题清空原子撤销与重做');
    // 构造同课两道不同的错题，不连接批改服务。
    await pg.evaluate(() => {
      const kid='MATH-LOGIC-0005', api=SubjectLearning.get('math');
      LearningUI.openCourse('math',kid);
      const c=api.context(kid);
      c.round=2;
      const ids=['P02','P03'].map(n=>kid+'-'+n);
      for (const id of ids) c.responses[id]={value:'试答',correct:false,snapshot:UNIFIED_LESSONS.question_index[id]};
      c.completedAt=new Date(Date.now()-3*86400000).toISOString();
      c.dueDate=Physics.dayKey();
      api.retry(kid,2);
      const r=api.context(kid);
      const retries=ids.map(id=>({...Subjects.newQuestionById(id),reviewSource:'wrong-retry'}));
      r.reviewQuestions=retries.concat(r.reviewQuestions.filter(q=>q.reviewSource!=='wrong-retry'));
      LearningUI.openCourse('math',kid);
      window.testGrades=[];
      api.gradeWithAI = (id,qid,value,round,opts) => {
        window.testGrades.push({qid,image:opts.handwritingImage});
        return new Promise(()=>{});
      };
    });
    const tab = async i => {
      await tapControl('.review-retry-capsule >> nth='+i);
      return center('.review-retry-panel:not([hidden]) .hw-canvas');
    };
    const [x2,y2]=await tab(1);
    await pen();
    await stroke(x2-50,y2,100,0);
    const [x1,y1]=await tab(0);
    await stroke(x1-50,y1,100,0);
    const [rx,ry]=await tab(1);
    await move(rx,ry);
    await key('Alt+Enter');
    assert.deepEqual(await pg.evaluate(()=>testGrades.map(q=>q.qid)),['MATH-LOGIC-0005-P03'],'不能提交隐藏的上一题');
    const [fx,fy]=await tab(0);
    await pg.evaluate(()=>{
      const c=document.querySelector('.review-retry-panel:not([hidden]) .hw-canvas');
      window.onlyStrokePad=HandwritingPad.getInstanceForElement(c);
      onlyStrokePad.clear();
    });
    await move(fx-50,fy);
    await down(fx-50,fy);
    await move(fx+50,fy,1);
    await key('Alt+Enter');
    await up(fx+50,fy);
    assert.deepEqual(await pg.evaluate(()=>[testGrades[1]?.qid,!!testGrades[1]?.image,
      testGrades[1]?.image===onlyStrokePad.exportImageDataUrl(),onlyStrokePad.getState().strokeCount]),
      ['MATH-LOGIC-0005-P02',true,true,1],'唯一一笔还没抬起也要按手写答案提交');
    await pg.evaluate(()=>{LearningUI.openCourse('biology','BIO-CELL-0001');});
    await frames();
    const [tx,ty]=await center('.is-multi-grid .hw-canvas');
    await pg.evaluate(()=>{
      const api=SubjectLearning.get('biology');
      api.gradeWithAI=SubjectLearning.get('math').gradeWithAI;
      window.currentPad=HandwritingPad.getInstanceForElement(document.querySelector('.is-multi-grid .hw-canvas'));
      currentPad.clear();
    });
    await pen();
    await stroke(tx-100,ty,60,0);
    await pg.evaluate(()=>{window.firstImage=currentPad.exportImageDataUrl();});
    await move(tx+50,ty-20);
    await down(tx+50,ty-20);
    await move(tx+50,ty+10,1);
    await key('Alt+Enter');
    await up(tx+50,ty+10);
    assert.deepEqual(await pg.evaluate(()=>[testGrades.length,testGrades[2]?.image===firstImage,
      testGrades[2]?.image===currentPad.exportImageDataUrl(),currentPad.getState().strokeCount]),
      [3,false,true,2],'交卷图要含最后一笔且抬笔不重复');
    console.log('通过：复习切题与未抬笔时的实际交卷图');
    // 走实际选区、框选确认和发送流程。浏览器只访问本地静态文件，模型调用在隔离页内截获。
    async function exerciseAskFlow(){
      const [ax,ay,len]=await pg.evaluate(()=>{
        window.inkQuestions=[];
        window.AI=Object.assign({},window.AI,{
          available:()=>true,state:()=>({status:{configured:true,capabilities:{image_input:true}}}),
          generate:(m)=>{inkQuestions.push(m);return Promise.resolve({ok:true,content:'本地测试回复'});}
        });
        const root=document.querySelector('.science-reading,.teaching-sheet');
        const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
        while(walk.nextNode()){
          const n=walk.currentNode, el=n.parentElement;
          if(n.textContent.trim().length<14 || el.closest('button,details,.katex,[hidden],[data-question-id],.physics-question,.course-question'))continue;
          const r=document.createRange();
          r.selectNodeContents(n);
          if(![...r.getClientRects()].some(b=>b.width>135 && b.height>10))continue;
          el.scrollIntoView({block:'center',behavior:'instant'});
          const box=[...r.getClientRects()].find(b=>b.width>135 && b.height>10);
          if(box && box.top>90 && box.bottom<innerHeight-70) return [Math.round(box.left+3),Math.round(box.top+box.height/2),120];
        }
        throw Error('没有可供拖选的讲义段落');
      });
      await frames();
      await pen();
      await pg.keyboard.down('F9');
      await stroke(ax,ay,len,0);
      await pg.keyboard.up('F9');
      await pg.waitForFunction(()=>StudyAssist.hasPopup(),null,{timeout:3000});
      const quote=await pg.evaluate(()=>getSelection().toString().trim());
      assert.ok(quote.length>=2,'F9 拖选讲义，松手保留选区');
      assert.equal((await state()).mode,'annot-pen','松开 K5 后恢复原画笔');
      const menu=pg.locator('.study-selection-menu');
      await menu.getByText('问 AI',{exact:true}).click();
      await pg.locator('[aria-label="向 AI 提问"]').fill('请解释选中这段');
      await key('Alt+Enter');
      await pg.waitForFunction(()=>inkQuestions.length===1,null,{timeout:3000});
      assert.ok(await pg.evaluate(q=>JSON.stringify(inkQuestions[0]).includes(q),quote),'K7 发送保留划词原文');
      await key('Alt+a');
      await frames();
      await key('F6');
      await stroke(ax,ay-10,180,70);
      await pg.waitForFunction(()=>DoubtAnnotator.isCapturePopoverOpen(),null,{timeout:3500});
      assert.equal(await pg.evaluate(()=>inkQuestions.length),1,'K1 框选完成前不得自动发送');
      await key('Alt+Enter');
      await pg.waitForFunction(()=>inkQuestions.length===2,null,{timeout:5000});
      assert.deepEqual(await pg.evaluate(()=>[
        StudyAssist.isOpen(),DoubtAnnotator.isCapturePopoverOpen(),inkQuestions.length,
        inkQuestions[1].at(-1).content.some(item=>item.type==='image_url' && item.image_url.url.startsWith('data:image/')),
        StudySupport.doubts(StudySupport.current(),false).some(d=>d.kind==='region')
      ]),[true,false,2,true,true],'K1 框选、K7 确认后带图发送一次并记入疑惑');
      await key('Alt+a');
      await frames();
    }
    await open('math','MATH-ALG-0002');
    await exerciseAskFlow();
    await pg.evaluate(()=>LearningUI.openCourse('english','GRAM-0001'));
    await frames();
    await exerciseAskFlow();
    assert.deepEqual(await pg.evaluate(()=>{
      const course=StudySupport.pageContext(), expectedPage=App.current();
      LearningUI.openCourse('english','GRAM-0002');
      const accepted=StudyAssist.openForDoubt({
        course,expectedPage,expectedCourseKey:course.key,autoSend:true,suggestedQuestion:'旧课的迟到回调'
      });
      return [StudySupport.pageContext().key!==course.key,accepted,StudyAssist.isOpen(),inkQuestions.length];
    }),[true,false,false,2],'同一学科切课后不接受旧截图回调');
    assert.deepEqual(errors,[]);
    console.log('通过：F9 拖选讲义、K7 引用发问、K1 框选带图发送与疑惑记录');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
