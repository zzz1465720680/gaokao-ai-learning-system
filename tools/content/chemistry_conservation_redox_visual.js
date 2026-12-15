  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryConservationRedox(v){
    var registry={"CHEM-BASE-0018": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0018.svg", "width": 900, "height": 1790, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0019": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0019.svg", "width": 900, "height": 1810, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0020": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0020.svg", "width": 900, "height": 1850, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0021": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0021.svg", "width": 900, "height": 1860, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-conservation-redox' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-conservation-redox',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'守恒与氧化还原方法完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
