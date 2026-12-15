/* The complete static inventory must be ready before course UI scripts run. */
(function(global){
  'use strict';
  try {
    if(!global.ScienceGuideModules)throw new Error('Science module loader is missing');
    global.ScienceGuideModules.finish();
  } catch(error) {
    var status=global.SCIENCE_GUIDE_MODULE_STATUS;
    if(!status || !status.firstError){status=global.SCIENCE_GUIDE_MODULE_STATUS={state:'failed',error:String(error.message||error),firstError:{phase:'finish',module_id:'',path:'js/core/science-guide-modules.js',message:String(error.message||error)},errors:[]};}
    status.state='failed';
    var show=function(){var alert=document.createElement('div');alert.id='science-module-load-error';alert.setAttribute('role','alert');alert.textContent='课程内容加载失败：'+status.firstError.path+'（'+status.firstError.message+'）。请补齐或重新同步这份课程文件后刷新。学习记录仍保留。';document.body.prepend(alert);};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});else show();
    throw error;
  }
})(window);
