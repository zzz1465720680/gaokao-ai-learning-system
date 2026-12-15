  // Begin fixed reviewed organic-structure SVG registry; never render caller URLs or markup.
  function organicStructureEvidence(v){
    var registry={
      'CHEM-ORGC-0001':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0001.svg',height:1066,alt:'有机结构表达与官能团：乙醇和二甲醚逐原子补氢、键线式与羧基连接；完整文字说明见正文。'},
      'CHEM-ORGC-0003':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0003.svg',height:1037,alt:'不饱和度：氢当量参照、两种同式结构与含氯分子的逐原子核对；完整文字说明见正文。'},
      'CHEM-ORGC-0004':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0004.svg',height:1009,alt:'构造异构：醇与醚分类、三种连接及反向编号去重；完整文字说明见正文。'},
      'CHEM-ORGC-0005':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0005.svg',height:1120,alt:'等效氢与取代计数：正丁烷反转、新戊烷固定第一处氯后的两类氢和两种二氯连接；完整文字说明见正文。'},
      'CHEM-ORGC-0029':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0029.svg',height:990,alt:'质谱、红外与核磁证据职责：乙醇与二甲醚的简化氢环境和基峰、分子离子峰区别；不是实测谱，完整文字说明见正文。'},
      'CHEM-ORGC-0030':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0030.svg',height:1235,alt:'燃烧守恒：碳氢氧计算、外加氧气的原子账、产物回代与同式不同连接反例；完整文字说明见正文。'}
    };
    if(v.source!=='fixed-collaborator-organic-structure-evidence' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];
    if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-structure-evidence',[h('p.hint',{text:'结构图保持400像素宽；窄屏可在图内左右滑动。图片无法加载时，完整条件、原子账、计算与证据边界仍可从正文阅读。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机结构与证据链图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // End fixed reviewed organic-structure SVG registry.
