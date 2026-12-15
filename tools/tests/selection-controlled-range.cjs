/* Deterministic text-boundary Range surrogate over LinkeDOM. No layout, browser
   visibility or pointer selection claim. Uses genuine bundled KaTeX DOM trees. */
function installRanges(document) {
  function index() {
    const bounds = new Map(), leaves = []; let offset = 0;
    function walk(node) {
      const start = offset;
      if (node.nodeType === 3) { leaves.push(node); offset += node.textContent.length; }
      else [...(node.childNodes || [])].forEach(walk);
      bounds.set(node, [start, offset]);
    }
    walk(document.body); return {bounds, leaves};
  }
  function point(node, offset, data) {
    const bounds = data.bounds.get(node);
    if (!bounds) throw Error('Range node not in document');
    if (node.nodeType === 3) return bounds[0] + offset;
    const children = [...node.childNodes];
    return offset ? data.bounds.get(children[offset - 1])[1] : bounds[0];
  }
  class ControlledRange {
    setStart(node, offset) { this.startContainer = node; this.startOffset = offset; }
    setEnd(node, offset) { this.endContainer = node; this.endOffset = offset; }
    selectNodeContents(node) { this.setStart(node, 0); this.setEnd(node, node.nodeType === 3 ? node.textContent.length : node.childNodes.length); }
    cloneRange() { const range = new ControlledRange(); Object.assign(range, this); return range; }
    get commonAncestorContainer() { let node = this.startContainer; while (!node.contains(this.endContainer)) node = node.parentNode; return node; }
    limits(data) { return [point(this.startContainer,this.startOffset,data), point(this.endContainer,this.endOffset,data)]; }
    compareBoundaryPoints(how, range) { const data=index(); return this.limits(data)[how===0?0:1] - range.limits(data)[how===0?0:1]; }
    intersectsNode(node) { const data=index(),[lo,hi]=this.limits(data),[a,b]=data.bounds.get(node); return hi>a && lo<b; }
    toString() { const data=index(),[lo,hi]=this.limits(data); return data.leaves.map(n=>n.textContent).join('').slice(lo,hi); }
    getBoundingClientRect() { return {left:300,bottom:240}; }
    cloneContents() {
      const data=index(),[lo,hi]=this.limits(data),fragment=document.createDocumentFragment(),ancestor=this.commonAncestorContainer;
      function clone(node) {
        const [a,b]=data.bounds.get(node); if (b<=lo || a>=hi) return null;
        if(node.nodeType===3) return document.createTextNode(node.textContent.slice(Math.max(0,lo-a),Math.min(b-a,hi-a)));
        const out=node.cloneNode(false); for(const child of node.childNodes){const next=clone(child);if(next)out.appendChild(next);} return out;
      }
      if(ancestor.nodeType===3) fragment.appendChild(clone(ancestor));
      else for(const child of ancestor.childNodes){const next=clone(child);if(next)fragment.appendChild(next);}
      return fragment;
    }
  }
  document.createRange=()=>new ControlledRange();
  return {
    select(node, start=0, end=node.textContent.length) {
      const nodes=[];function walk(n){if(n.nodeType===3)nodes.push(n);else [...n.childNodes].forEach(walk);}walk(node);
      let offset=0,first,last;for(const n of nodes){const limit=offset+n.textContent.length;if(!first&&start<limit)first=[n,start-offset];if(end>offset&&end<=limit){last=[n,end-offset];break;}offset=limit;}
      const range=new ControlledRange(); range.setStart(...first);range.setEnd(...last); return this.selection(range);
    },
    all(node) { const range=new ControlledRange(); range.selectNodeContents(node);return this.selection(range); },
    selection(range) {return {isCollapsed:false,rangeCount:1,toString:()=>range.toString(),getRangeAt:()=>range};}
  };
}
module.exports={installRanges};
