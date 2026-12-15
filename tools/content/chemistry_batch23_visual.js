  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch23(v){
    var registry={"CHEM-STRC-0024": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0024.svg", "width": 900, "height": 2250, "alt": "晶胞共享、坐标与组成完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0025": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0025.svg", "width": 900, "height": 2250, "alt": "立方晶胞接触方向与堆积率完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0027": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0027.svg", "width": 900, "height": 2250, "alt": "空隙占位、组成与局部配位完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0028": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0028.svg", "width": 900, "height": 2250, "alt": "结构与性质：把证据连成解释完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch23' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch23',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
