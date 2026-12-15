  // Fixed accepted ester/polymers three-lesson registry: no caller URL or markup is rendered.
  function organicEsterPolymersThree(v){
    var registry={"CHEM-ORGC-0021": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0021.svg", "height": 556, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0027": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0027.svg", "height": 493, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0028": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0028.svg", "height": 587, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-ester-polymers-three' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-ester-polymers-three',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机化学图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
