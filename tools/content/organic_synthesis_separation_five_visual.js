  // Fixed accepted synthesis/separation five-lesson registry: no caller URL or markup is rendered.
  function organicSynthesisSeparationFive(v){
    var registry={"CHEM-ORGC-0031": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-ORGC-0031.svg", "height": 729, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0032": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-ORGC-0032.svg", "height": 747, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0017": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0017.svg", "height": 733, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0018": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0018.svg", "height": 684, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0019": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0019.svg", "height": 751, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-synthesis-separation-five' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-synthesis-separation-five',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机合成与分离图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
