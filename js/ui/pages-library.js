/* Shared, paginated subject → module → topic → item browsing. */
(function (global) {
  'use strict';
  var h = UI.h, Pages = global.Pages;
  function btn(text, fn, primary) { return h('button.btn' + (primary ? '.primary' : ''), { type: 'button', text: text, onclick: fn }); }
  function p(text, cls) { return h('p' + (cls ? '.' + cls : ''), { text: text, style: { whiteSpace: 'pre-wrap' } }); }
  function detail(title, body) { return h('details.study-details', [h('summary', { text: title }), h('div', body)]); }
  function glueMathPunctuation(root) {
    if (!root || !root.querySelectorAll || !global.document || !document.createElement) return;
    var nodes = Array.from(root.querySelectorAll('.katex'));
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.parentNode) continue;
      if (el.closest && (el.closest('.katex-display') || el.closest('.math-punct-glue'))) continue;
      var next = el.nextSibling;
      if (!next || next.nodeType !== 3) continue;
      var val = String(next.nodeValue || '');
      var m = /^([，。；：、！？）》」』】]+)/.exec(val);
      if (!m) continue;
      var wrap = document.createElement('span');
      wrap.className = 'math-punct-glue';
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
      wrap.appendChild(document.createTextNode(m[1]));
      if (val.length === m[1].length) next.parentNode.removeChild(next);
      else next.nodeValue = val.slice(m[1].length);
    }
  }
  var MATH_RENDER_OPTS = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false }
    ],
    throwOnError: false,
    trust: false,
    strict: 'ignore'
  };
  if (global.PageLifecycle && typeof global.PageLifecycle.registerCleanup === 'function' && global.UI && typeof UI.cancelMathProgressive === 'function') {
    global.PageLifecycle.registerCleanup('learning-math-progressive', UI.cancelMathProgressive);
  }
  function math(root) {
    if (!global.renderMathInElement || !root) return;
    if (global.UI && typeof UI.renderMathProgressive === 'function') {
      UI.renderMathProgressive(root, MATH_RENDER_OPTS, glueMathPunctuation);
      return;
    }
    var txt = root.textContent || '';
    if (txt.indexOf('$') < 0 && txt.indexOf('\\') < 0) return;
    renderMathInElement(root, MATH_RENDER_OPTS);
    glueMathPunctuation(root);
  }

  function protectMathAndCode(text, transformFn) {
    var src = String(text == null ? '' : text);
    var segs = [];
    var out = '';
    var i = 0, n = src.length;
    function pushSeg(raw) {
      var idx = segs.length;
      segs.push(raw);
      return '\uE000S' + idx + '\uE001';
    }
    while (i < n) {
      var ch = src.charAt(i);
      if (ch === '`') {
        var tLen = 1;
        while (i + tLen < n && src.charAt(i + tLen) === '`') tLen++;
        var closeTick = src.indexOf(src.slice(i, i + tLen), i + tLen);
        if (closeTick >= 0) {
          out += pushSeg(src.slice(i, closeTick + tLen));
          i = closeTick + tLen;
          continue;
        }
      }
      if (ch === '\\' && (src.charAt(i + 1) === '(' || src.charAt(i + 1) === '[')) {
        var bsPre = 0, k = i - 1;
        while (k >= 0 && src.charAt(k) === '\\') { bsPre++; k--; }
        if (bsPre % 2 === 0) {
          var endTok = src.charAt(i + 1) === '(' ? '\\)' : '\\]';
          var endPos = src.indexOf(endTok, i + 2);
          while (endPos >= 0) {
            var bsEnd = 0, k2 = endPos - 1;
            while (k2 >= 0 && src.charAt(k2) === '\\') { bsEnd++; k2--; }
            if (bsEnd % 2 === 0) break;
            endPos = src.indexOf(endTok, endPos + 2);
          }
          if (endPos >= 0) {
            out += pushSeg(src.slice(i, endPos + 2));
            i = endPos + 2;
            continue;
          }
        }
      }
      if (ch === '$') {
        var bsD = 0, kd = i - 1;
        while (kd >= 0 && src.charAt(kd) === '\\') { bsD++; kd--; }
        if (bsD % 2 === 0) {
          var isDisp = src.charAt(i + 1) === '$';
          var delim = isDisp ? '$$' : '$';
          var canOpen = isDisp || (!/\s/.test(src.charAt(i + 1)) && !/\d/.test(src.charAt(i - 1)));
          if (canOpen) {
            var endD = src.indexOf(delim, i + delim.length);
            while (endD >= 0) {
              var bsEd = 0, ked = endD - 1;
              while (ked >= 0 && src.charAt(ked) === '\\') { bsEd++; ked--; }
              if (bsEd % 2 === 0) {
                var innerD = src.slice(i + delim.length, endD);
                var hasEnvBlock = innerD.indexOf('\\begin{') >= 0 && innerD.indexOf('\\end{') >= 0;
                if (isDisp || (innerD.length > 0 && !/\s$/.test(innerD) && (innerD.indexOf('\n') < 0 || hasEnvBlock) && !/\d/.test(src.charAt(endD + 1)))) {
                  break;
                }
              }
              endD = src.indexOf(delim, endD + delim.length);
            }
            if (endD >= 0) {
              out += pushSeg(src.slice(i, endD + delim.length));
              i = endD + delim.length;
              continue;
            }
          }
        }
      }
      out += ch;
      i++;
    }
    var transformed = transformFn(out);
    return String(transformed).replace(/\uE000S(\d+)\uE001/g, function (_, idxStr) {
      var idx = Number(idxStr);
      return idx >= 0 && idx < segs.length ? segs[idx] : _;
    });
  }

  function unescapeDisplayNewlines(str) {
    var s = String(str == null ? '' : str);
    if (global.AI && typeof AI.normalizeAiText === 'function') {
      return AI.normalizeAiText(s);
    }
    if (s.indexOf('\\n') < 0 && s.indexOf('\\r') < 0) return s.replace(/\r\n/g, '\n');
    return protectMathAndCode(s.replace(/\r\n/g, '\n'), function (plain) {
      var LATEX_N_CMD_RE = /^\\(?:ne|neq|neg|ni|not|notin|notsubset|nu|nabla|natural|nless|ngtr|nleq|ngeq|nmid|nparallel|nsim|ncong|nsubseteq|nsupseteq|ntriangleleft|ntriangleright|nleftarrow|nrightarrow|nLeftarrow|nRightarrow|nleftrightarrow|nLeftrightarrow|nwarrow|nearrow|nexists|newline|noindent)(?![a-zA-Z])/;
      return plain.replace(/\\r\\n/g, '\n').replace(/(\\+)(n)/g, function (m, slashes, ch, offset, full) {
        if (slashes.length % 2 === 0) return m;
        if (LATEX_N_CMD_RE.test('\\' + full.slice(offset + slashes.length))) return m;
        return slashes.slice(0, -1) + '\n';
      });
    });
  }

  function breakMultiConditionPoints(text) {
    return protectMathAndCode(text, function (plain) {
      return plain.split('\n').map(function (line) {
        var s = line;
        var hasCircledPair = /[①]/.test(s) && /[②]/.test(s);
        if (hasCircledPair) {
          s = s.replace(/([：:；;。，,])\s*(?=[①②③④⑤⑥⑦⑧])/g, '$1\n');
          s = s.replace(/([；;。])\s*(?=由\s*[②③④⑤⑥⑦⑧])/g, '$1\n');
        }
        var hasHalfParenPair = /\(1\)/.test(s) && /\(2\)/.test(s);
        var hasFullParenPair = /（1）/.test(s) && /（2）/.test(s);
        if (hasHalfParenPair || hasFullParenPair) {
          s = s.replace(/([：:；;。])\s*(?=[(（][1-9][)）])/g, '$1\n');
          s = s.replace(/([；;。])\s*(?=第\s*[(（][2-9][)）])/g, '$1\n');
        }
        var hasCnClassPair = (/第一[类种步条]/.test(s) && /第二[类种步条]/.test(s)) ||
          (/(?:情况|情形)一/.test(s) && /(?:情况|情形)二/.test(s));
        if (hasCnClassPair) {
          s = s.replace(/([：:；;。])\s*(?=(?:第[一二三四五六][类种步条]|(?:情况|情形)[一二三四五六]))/g, '$1\n');
        }
        var optMatches = s.match(/(?:^|[：:；;。])\s*(?:选项\s*[A-H]|[A-H]\s*(?:项|选项|[\.：:])|[A-H]、(?![A-H]))/g);
        if (optMatches && optMatches.length >= 2) {
          s = s.replace(/([：:；;。])\s*(?=(?:选项\s*[A-H]|[A-H]\s*(?:项|选项|[\.：:])|[A-H]、(?![A-H])))/g, '$1\n');
        }
        return s;
      }).join('\n');
    });
  }

  function formatMathText(text, opts) {
    if (text == null || text === '') return '';
    opts = opts || {};
    var s = String(text);
    if (opts.unescapeNewlines !== false) {
      s = unescapeDisplayNewlines(s);
    }
    if (opts.stripMarkdown) {
      s = protectMathAndCode(s, function (plain) {
        return plain
          .replace(/\*\*([^*\n]+)\*\*/g, '$1')
          .replace(/^[ \t]*#{1,6}[ \t]+/gm, '');
      });
    }
    if (opts.breakPoints) {
      s = breakMultiConditionPoints(s);
    }
    return s;
  }

  function splitSolutionBlocks(text) {
    var src = String(text == null ? '' : text);
    var blocks = [];
    var cur = '';
    var i = 0, n = src.length;
    var inFence = false, mathBlock = '';
    while (i < n) {
      if (!mathBlock && src.slice(i, i + 3) === '```') {
        inFence = !inFence;
        cur += '```';
        i += 3;
        continue;
      }
      if (!inFence && !mathBlock) {
        if (src.slice(i, i + 2) === '$$') {
          var bs = 0, k = i - 1;
          while (k >= 0 && src.charAt(k) === '\\') { bs++; k--; }
          if (bs % 2 === 0) { mathBlock = '$$'; cur += '$$'; i += 2; continue; }
        }
        if (src.slice(i, i + 2) === '\\[') {
          var bs2 = 0, k2 = i - 1;
          while (k2 >= 0 && src.charAt(k2) === '\\') { bs2++; k2--; }
          if (bs2 % 2 === 0) { mathBlock = '\\]'; cur += '\\['; i += 2; continue; }
        }
      } else if (mathBlock && src.slice(i, i + mathBlock.length) === mathBlock) {
        var bs3 = 0, k3 = i - 1;
        while (k3 >= 0 && src.charAt(k3) === '\\') { bs3++; k3--; }
        if (bs3 % 2 === 0) {
          cur += mathBlock;
          i += mathBlock.length;
          mathBlock = '';
          continue;
        }
      }
      var ch = src.charAt(i);
      if (!inFence && !mathBlock && ch === '\n') {
        if (cur.trim()) blocks.push(cur.replace(/^[ \t]+|[ \t]+$/g, ''));
        cur = '';
        i++;
        continue;
      }
      cur += ch;
      i++;
    }
    if (cur.trim()) blocks.push(cur.replace(/^[ \t]+|[ \t]+$/g, ''));
    return blocks;
  }

  function buildInlineTokenChildren(text) {
    var src = String(text == null ? '' : text);
    if (src.indexOf('`') < 0) return null;
    var parts = [], buf = '', i = 0, n = src.length, hasToken = false;
    while (i < n) {
      var ch = src.charAt(i);
      if (ch === '\\' && (src.charAt(i + 1) === '(' || src.charAt(i + 1) === '[')) {
        var endPos = src.indexOf(src.charAt(i + 1) === '(' ? '\\)' : '\\]', i + 2);
        if (endPos >= 0) { buf += src.slice(i, endPos + 2); i = endPos + 2; continue; }
      }
      if (ch === '$') {
        var delim = src.charAt(i + 1) === '$' ? '$$' : '$';
        var endD = src.indexOf(delim, i + delim.length);
        if (endD > i + delim.length) { buf += src.slice(i, endD + delim.length); i = endD + delim.length; continue; }
      }
      if (ch === '`' && src.charAt(i + 1) !== '`') {
        var closeIdx = src.indexOf('`', i + 1);
        var inner = closeIdx > i + 1 ? src.slice(i + 1, closeIdx) : '';
        if (inner && inner.indexOf('\n') < 0 && inner.trim()) {
          if (buf) { parts.push(buf); buf = ''; }
          parts.push(h('code.q-inline-token', { text: inner }));
          hasToken = true; i = closeIdx + 1; continue;
        }
      }
      buf += ch; i++;
    }
    if (!hasToken) return null;
    if (buf) parts.push(buf);
    return parts;
  }

  function renderRichParagraph(text, cls) {
    var children = buildInlineTokenChildren(text);
    return children ? h('p' + (cls ? '.' + cls : ''), children) : p(text, cls);
  }

  function renderTextBlocks(text, wrapCls, lineCls) {
    if (text == null || !String(text).trim()) return null;
    var lines = splitSolutionBlocks(formatMathText(text, { unescapeNewlines: true, stripMarkdown: true, breakPoints: true }));
    return lines.length ? h('div.' + wrapCls, lines.map(function (line) { return renderRichParagraph(line, lineCls); })) : null;
  }

  function renderSolutionNodes(text) { return renderTextBlocks(text, 'ai-solution-body', 'ai-solution-line'); }
  function renderExplainParagraphs(text) { return renderTextBlocks(text, 'fb-explain-body', 'fb-explain-line'); }

  /* ------------------------------------------------------------------ *
   * 学生作答 / 错题归因公式预览规范化 + 题干 KaTeX 复制保真（ES5 零依赖）
   * ------------------------------------------------------------------ */
  var UNICODE_MATH_SIGNAL_RE = /[∁∪∩∅⊆⊇⊂⊃∈∉≤≥≠≈±×÷·∞⇒⇔→←↔√∠⊥∥△πθασβγλμωΔΩ∑∫ℝℕℤℚ↑↓∵∴∀∃≡≅∼∝²³⁰¹⁴⁵⁶⁷⁸⁹]/;
  var UNICODE_MATH_MAP = {
    '∁': '\\complement ',
    '∪': ' \\cup ',
    '∩': ' \\cap ',
    '∅': '\\varnothing ',
    '⊆': ' \\subseteq ',
    '⊇': ' \\supseteq ',
    '⊂': ' \\subset ',
    '⊃': ' \\supset ',
    '∈': ' \\in ',
    '∉': ' \\notin ',
    '≤': ' \\le ',
    '≥': ' \\ge ',
    '≠': ' \\ne ',
    '≈': ' \\approx ',
    '±': ' \\pm ',
    '×': ' \\times ',
    '÷': ' \\div ',
    '·': ' \\cdot ',
    '∞': '\\infty ',
    '⇔': ' \\Leftrightarrow ',
    '⇒': ' \\Rightarrow ',
    '→': ' \\to ',
    '←': ' \\leftarrow ',
    '↔': ' \\leftrightarrow ',
    '⊥': ' \\perp ',
    '∥': ' \\parallel ',
    '∠': '\\angle ',
    '△': '\\triangle ',
    'ℝ': '\\mathbb{R}',
    'ℕ': '\\mathbb{N}',
    'ℤ': '\\mathbb{Z}',
    'ℚ': '\\mathbb{Q}',
    'π': '\\pi ',
    'α': '\\alpha ',
    'β': '\\beta ',
    'γ': '\\gamma ',
    'σ': '\\sigma ',
    'θ': '\\theta ',
    'λ': '\\lambda ',
    'μ': '\\mu ',
    'ω': '\\omega ',
    'Δ': '\\Delta ',
    'Ω': '\\Omega ',
    '∑': '\\sum ',
    '∫': '\\int ',
    '↑': '\\uparrow ',
    '↓': '\\downarrow ',
    '∵': '\\because ',
    '∴': '\\therefore ',
    '∀': '\\forall ',
    '∃': '\\exists ',
    '≡': ' \\equiv ',
    '≅': ' \\cong ',
    '∼': ' \\sim ',
    '∝': ' \\propto ',
    '°': '^{\\circ}',
    '℃': '^{\\circ}\\mathrm{C}'
  };
  var SUPERSCRIPT_DIGIT_MAP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

  function hasStrongPlainMathSignal(core) {
    if (!core) return false;
    if (/^\(\d+\)$|^\[\d+\]$|^\d+[.)]$/.test(core)) return false;
    if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(core)) return false;
    if (/^https?:\/\//i.test(core)) return false;
    if (/\\[a-zA-Z]{2,}/.test(core)) return true;
    if (UNICODE_MATH_SIGNAL_RE.test(core)) return true;
    if (/\d\s*[°℃]/.test(core)) return true;
    if (/(?:^|[^A-Za-z])C_[UR]\s*(?:[A-Z](?![a-z0-9_])|\([^()\n]+\))/.test(core)) return true;
    // 排除纯英文多词自然语言句（无明确运算符/公式符号）
    var hasMultiWordProse = /[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(core);
    if (!hasMultiWordProse && /(?:[A-Za-z0-9\)\]])[_^](?:\{[^{}\n]+\}|-?\d+|[A-Za-z](?![a-z]{2,}))/.test(core)) {
      if (!/^[a-z]{2,}_[a-z]{2,}(?:_[a-z0-9]+)*$/i.test(core)) return true;
    }
    if (!hasMultiWordProse && (/<=>|=>|<=|>=|!=/.test(core) || (/[=<>]/.test(core) && /[A-Za-z0-9]/.test(core)))) {
      return true;
    }
    if (!hasMultiWordProse && /\{[^{}\n]*[|,][^{}\n]*\}/.test(core)) return true;
    return false;
  }

  /* 规范单行中误带内侧空白的 $ ... $ 公式（如 $ 3 \in S $ → $3 \in S$），避开货币数字与代码块 */
  function normalizeSpacedInlineMath(src) {
    if (!src || src.indexOf('$') < 0) return src;
    var out = '';
    var i = 0, n = src.length;
    while (i < n) {
      var ch = src.charAt(i);
      if (ch === '`') {
        var tLen = 1;
        while (i + tLen < n && src.charAt(i + tLen) === '`') tLen++;
        var closeTick = src.indexOf(src.slice(i, i + tLen), i + tLen);
        if (closeTick >= 0) {
          out += src.slice(i, closeTick + tLen);
          i = closeTick + tLen;
          continue;
        }
      }
      if (ch === '$') {
        var bs = 0, k = i - 1;
        while (k >= 0 && src.charAt(k) === '\\') { bs++; k--; }
        if (bs % 2 === 0) {
          if (src.charAt(i + 1) === '$') {
            var endDisp = src.indexOf('$$', i + 2);
            if (endDisp >= 0) {
              out += src.slice(i, endDisp + 2);
              i = endDisp + 2;
              continue;
            }
          } else if (!/\d/.test(src.charAt(i - 1))) {
            var lineEnd = src.indexOf('\n', i + 1);
            var limit = lineEnd >= 0 ? lineEnd : n;
            var j = i + 1;
            var closePos = -1;
            while (j < limit) {
              if (src.charAt(j) === '$') {
                var bs2 = 0, k2 = j - 1;
                while (k2 >= 0 && src.charAt(k2) === '\\') { bs2++; k2--; }
                if (bs2 % 2 === 0 && src.charAt(j + 1) !== '$') {
                  closePos = j;
                  break;
                }
              }
              j++;
            }
            if (closePos > i + 1 && !/\d/.test(src.charAt(closePos + 1))) {
              var inner = src.slice(i + 1, closePos);
              var trimmed = inner.replace(/^[ \t]+|[ \t]+$/g, '');
              var hadSpace = trimmed.length !== inner.length;
              if (hadSpace && trimmed && (/\\[a-zA-Z]{2,}/.test(trimmed) || UNICODE_MATH_SIGNAL_RE.test(trimmed) || /[=<>^_{}]/.test(trimmed))) {
                out += '$' + trimmed + '$';
                i = closePos + 1;
                continue;
              }
            }
          }
        }
      }
      out += ch;
      i++;
    }
    return out;
  }

  function convertPlainMathToTex(core) {
    var s = String(core || '');
    // 1. 补集简写：∁_U A / ∁_{U} A / ∁ UA / ∁ U B / ∁U(A∩B) / C_U A
    s = s.replace(/∁\s*_\s*\{([^{}\n]+)\}\s*([A-Za-z]|\([^()\n]+\))/g, '\\complement_{$1} $2');
    s = s.replace(/∁\s*_\s*([A-Za-z0-9])\s*([A-Za-z]|\([^()\n]+\))/g, '\\complement_{$1} $2');
    s = s.replace(/∁\s*([URNZ])\s*([A-Za-z]|\([^()\n]+\))/g, '\\complement_{$1} $2');
    s = s.replace(/∁\s*_\s*([A-Za-z0-9])/g, '\\complement_{$1}');
    s = s.replace(/(^|[^A-Za-z])C_([UR])\s*(?:([A-Z])(?![a-z0-9_])|(\([^()\n]+\)))/g, function (_, pre, univ, sym, grp) {
      return pre + '\\complement_{' + univ + '} ' + (sym || grp);
    });
    // 2. 常见函数简写、Unicode 上标与无花括号负/多位上下标
    s = s.replace(/\bsqrt\(([^()\n]+)\)/g, '\\sqrt{$1}');
    s = s.replace(/⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (_, digs) {
      return '^{-' + digs.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (d) { return SUPERSCRIPT_DIGIT_MAP[d] || d; }) + '}';
    });
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (digs) {
      var ascii = digs.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (d) { return SUPERSCRIPT_DIGIT_MAP[d] || d; });
      return ascii.length > 1 ? ('^{' + ascii + '}') : ('^' + ascii);
    });
    s = s.replace(/([_^])(-?\d{2,}|-\d+)/g, '$1{$2}');
    // 3. 保护 LaTeX 命令与上下标花括号，将其余集合花括号转为 \{ \}
    var braceStash = [];
    function stashBrace(m) {
      var idx = braceStash.length;
      braceStash.push(m);
      return '\uE002B' + idx + '\uE003';
    }
    s = s.replace(/\\[a-zA-Z]+(?:\{[^{}\n]*\})+/g, stashBrace);
    s = s.replace(/[_^]\{[^{}\n]*\}/g, stashBrace);
    s = s.replace(/\\([{}])/g, stashBrace);
    s = s.replace(/\{/g, '\\{').replace(/\}/g, '\\}');
    s = s.replace(/\uE002B(\d+)\uE003/g, function (_, idx) { return braceStash[Number(idx)] || ''; });
    // 4. ASCII 关系与逻辑符号
    s = s.replace(/<=>/g, ' \\Leftrightarrow ')
      .replace(/=>/g, ' \\Rightarrow ')
      .replace(/<=/g, ' \\le ')
      .replace(/>=/g, ' \\ge ')
      .replace(/!=/g, ' \\ne ')
      .replace(/\+-/g, ' \\pm ');
    // 5. Unicode 数学符号转标准 LaTeX
    s = s.replace(/[∁∪∩∅⊆⊇⊂⊃∈∉≤≥≠≈±×÷·∞⇒⇔→←↔∠⊥∥△πθασβγλμωΔΩ∑∫ℝℕℤℚ↑↓∵∴∀∃≡≅∼∝°℃]/g, function (ch) {
      return UNICODE_MATH_MAP[ch] || ch;
    });
    s = s.replace(/√\(([^()\n]+)\)/g, '\\sqrt{$1}').replace(/√([A-Za-z0-9]+)/g, '\\sqrt{$1}').replace(/√/g, '\\sqrt{}');
    return s.replace(/[ \t]{2,}/g, ' ').trim();
  }

  function formatPreviewMath(raw, opts) {
    opts = opts || {};
    var src = String(raw == null ? '' : raw);
    if (!src.trim()) return { text: src, hasMath: false };
    var subj = String(opts.subject || '').toLowerCase();
    var allowPlain = opts.plainMath !== undefined ? !!opts.plainMath : (subj !== 'english' && subj !== 'chinese');
    src = normalizeSpacedInlineMath(src);
    var hasExplicitMath = false;
    var convertedCount = 0;

    // 复用 protectMathAndCode：已用 $...$/$$...$$/\(...\)/\[...\] 包裹的公式保持原样
    var out = protectMathAndCode(src, function (plain) {
      if (/\uE000S\d+\uE001/.test(plain)) {
        // 检查被保护片段是否包含数学分隔符（而非纯反引号代码）
        if (/\$|\\\(|\\\[/.test(src)) hasExplicitMath = true;
      }
      if (!allowPlain) return plain;
      var parts = plain.split(/([\u3400-\u9fff\uf900-\ufaff，。；：、！？（）【】《》“”‘’\n\uE000-\uE001]+)/);
      for (var i = 0; i < parts.length; i++) {
        var seg = parts[i];
        if (!seg || /^[\u3400-\u9fff\uf900-\ufaff，。；：、！？（）【】《》“”‘’\n\uE000-\uE001]+$/.test(seg)) continue;
        var mLead = /^([ \t]*)/.exec(seg);
        var lead = mLead ? mLead[1] : '';
        var mTrail = /([ \t]*)$/.exec(seg);
        var trail = mTrail ? mTrail[1] : '';
        var core = seg.slice(lead.length, seg.length - trail.length);
        if (!core) continue;
        var endPunct = '';
        var mPunct = /([,;]+)$/.exec(core);
        if (mPunct) {
          endPunct = mPunct[1];
          core = core.slice(0, -endPunct.length).replace(/[ \t]+$/, '');
        }
        if (!hasStrongPlainMathSignal(core)) continue;
        var tex = convertPlainMathToTex(core);
        if (!tex) continue;
        convertedCount++;
        parts[i] = lead + '$' + tex + '$' + endPunct + trail;
      }
      return parts.join('');
    });
    return { text: out, hasMath: hasExplicitMath || convertedCount > 0 };
  }

  function createMathPreview(ctrl, opts) {
    if (!ctrl || !global.document) return null;
    opts = opts || {};
    var collapsed = false;
    var box = h('div.math-answer-preview', { hidden: 'hidden', 'aria-live': 'polite' });
    var toggleBtn = h('button.math-answer-preview-toggle', {
      type: 'button',
      text: '收起',
      'aria-expanded': 'true',
      title: '收起或展开公式实时预览',
      onclick: function () {
        collapsed = !collapsed;
        box.classList && box.classList.toggle('is-collapsed', collapsed);
        body.hidden = collapsed;
        if (body.setAttribute) {
          if (collapsed) body.setAttribute('hidden', '');
          else body.removeAttribute('hidden');
        }
        toggleBtn.textContent = collapsed ? '展开预览' : '收起';
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      }
    });
    var head = h('div.math-answer-preview-head', [
      h('span.math-answer-preview-label', { text: opts.label || '公式实时预览' }),
      toggleBtn
    ]);
    var body = h('div.math-answer-preview-body');
    box.appendChild(head);
    box.appendChild(body);
    var timer = null;
    var lastVal = null;

    function syncNow() {
      if (timer) {
        global.clearTimeout(timer);
        timer = null;
      }
      var val = String(ctrl.value != null ? ctrl.value : '');
      if (val === lastVal) return;
      lastVal = val;
      var res = formatPreviewMath(val, opts);
      if (!res.hasMath) {
        box.hidden = true;
        if (box.setAttribute) box.setAttribute('hidden', '');
        body.textContent = '';
        return;
      }
      box.hidden = false;
      if (box.removeAttribute) box.removeAttribute('hidden');
      body.textContent = res.text;
      math(body);
    }

    function scheduleSync() {
      if (timer) global.clearTimeout(timer);
      if (global.setTimeout) {
        timer = global.setTimeout(syncNow, 80);
      } else {
        syncNow();
      }
    }

    if (typeof ctrl.addEventListener === 'function') {
      ctrl.addEventListener('input', scheduleSync);
    }
    syncNow();
    box.syncMathPreview = syncNow;
    return box;
  }

  function copyPlainText(str) {
    var txt = String(str == null ? '' : str);
    if (!txt) return;
    if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
      Promise.resolve(global.navigator.clipboard.writeText(txt)).then(function () {
        if (global.UI && UI.toast) UI.toast('已复制作答原文');
      }).catch(function () {
        fallbackCopyText(txt);
      });
      return;
    }
    fallbackCopyText(txt);
  }

  function fallbackCopyText(txt) {
    var d = global.document;
    if (!d || !d.body || typeof d.createElement !== 'function') return;
    var tmp = d.createElement('textarea');
    tmp.value = txt;
    tmp.setAttribute('readonly', 'readonly');
    tmp.style.position = 'fixed';
    tmp.style.left = '-9999px';
    tmp.style.opacity = '0';
    d.body.appendChild(tmp);
    try {
      if (typeof tmp.select === 'function') tmp.select();
      if (typeof d.execCommand === 'function') d.execCommand('copy');
      if (global.UI && UI.toast) UI.toast('已复制作答原文');
    } catch (e) {} finally {
      if (tmp.parentNode) tmp.parentNode.removeChild(tmp);
    }
  }

  /* 已提交作答 KaTeX 渲染展示框：替代裸露 disabled textarea 显示原始 $...$ LaTeX 源码 */
  function createSubmittedAnswerDisplay(value, opts) {
    if (!global.document) return null;
    opts = opts || {};
    var raw = String(value == null ? '' : value);
    var trimmed = raw.trim();
    var formatted = trimmed ? formatPreviewMath(raw, { subject: opts.subject || '' }) : { text: '', hasMath: false };
    var copyBtn = trimmed ? h('button.submitted-answer-copy', {
      type: 'button',
      text: '复制原文',
      title: '复制我提交的作答原文（保留公式源码，便于订正或复用）',
      onclick: function () { copyPlainText(raw); }
    }) : null;
    var head = h('div.submitted-answer-head', [
      h('span.submitted-answer-label', { text: opts.label || '已提交作答' }),
      copyBtn
    ]);
    var body = h('div.submitted-answer-body' + (trimmed ? '' : '.is-empty'));
    body.textContent = trimmed ? formatted.text : '（未填写文字作答）';
    var box = h('div.submitted-answer-box', [head, body]);
    if (trimmed) math(body);
    return box;
  }

  function attachSubmittedAnswerView(ctrl, value, opts) {
    var display = createSubmittedAnswerDisplay(value, opts);
    if (display && ctrl && ctrl.classList) {
      ctrl.classList.add('answer-ctrl-rendered-hidden');
    }
    return display;
  }

  /* 大题编辑框温和自动增高：减少 5 行固定框的小滚动条，超过上限再内部滚动 */
  function bindAutoGrowTextarea(ta, opts) {
    if (!ta || !ta.style || typeof ta.addEventListener !== 'function') return ta;
    opts = opts || {};
    var minH = Number(opts.minHeight) || 116;
    var maxH = Number(opts.maxHeight) || 320;
    function syncHeight() {
      if (!ta || ta.isConnected === false) return;
      if (!ta.scrollHeight) return;
      var val = String(ta.value || '');
      if (!val && ta.scrollHeight <= minH) {
        if (ta.style.height !== minH + 'px') ta.style.height = minH + 'px';
        return;
      }
      ta.style.height = 'auto';
      var next = Math.max(minH, Math.min(maxH, ta.scrollHeight + 2));
      ta.style.height = next + 'px';
    }
    ta.addEventListener('input', syncHeight);
    if (!String(ta.value || '')) {
      ta.style.height = minH + 'px';
    } else if (ta.isConnected) {
      syncHeight();
    } else if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(syncHeight);
    } else {
      syncHeight();
    }
    ta.syncAutoGrow = syncHeight;
    return ta;
  }

  var katexCopyBound = false;
  function extractKatexSelectionText(sel) {
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var range = sel.getRangeAt(0);
    if (!range) return null;
    var anc = range.commonAncestorContainer;
    var ancEl = anc && anc.nodeType === 1 ? anc : (anc && anc.parentNode);
    if (ancEl && ancEl.closest && ancEl.closest('input, textarea, [contenteditable="true"]')) return null;

    var hostKatex = ancEl && ancEl.closest ? ancEl.closest('.katex') : null;
    var frag = range.cloneContents();
    var wrapper = document.createElement('div');
    wrapper.appendChild(frag);
    var katexNodes = wrapper.querySelectorAll ? wrapper.querySelectorAll('.katex') : [];

    if (katexNodes && katexNodes.length) {
      for (var i = 0; i < katexNodes.length; i++) {
        var kn = katexNodes[i];
        if (!kn || !kn.parentNode) continue;
        if (kn.parentNode.closest && kn.parentNode.closest('.katex')) continue;
        var ann = kn.querySelector && kn.querySelector('annotation[encoding="application/x-tex"]');
        var tex = ann ? String(ann.textContent || '').trim() : '';
        if (!tex) continue;
        var isDisp = !!(kn.closest && kn.closest('.katex-display'));
        var delim = isDisp ? '$$' : '$';
        kn.parentNode.replaceChild(document.createTextNode(delim + tex + delim), kn);
      }
      // 清除残余的半截 .katex-mathml 避免复制重复
      var strayMathml = wrapper.querySelectorAll ? wrapper.querySelectorAll('.katex-mathml') : [];
      for (var j = 0; j < strayMathml.length; j++) {
        if (strayMathml[j] && strayMathml[j].parentNode) strayMathml[j].parentNode.removeChild(strayMathml[j]);
      }
      return wrapper.textContent;
    }

    if (hostKatex) {
      var hostAnn = hostKatex.querySelector && hostKatex.querySelector('annotation[encoding="application/x-tex"]');
      var hostTex = hostAnn ? String(hostAnn.textContent || '').trim() : '';
      if (hostTex) {
        var hostHtml = hostKatex.querySelector && hostKatex.querySelector('.katex-html');
        var fullNorm = String((hostHtml ? hostHtml.textContent : hostKatex.textContent) || '').replace(/\s+/g, '');
        var selNorm = String(sel.toString() || '').replace(/\s+/g, '');
        if (!fullNorm || selNorm.length >= Math.max(1, Math.floor(fullNorm.length * 0.6))) {
          var hostDisp = !!(hostKatex.closest && hostKatex.closest('.katex-display'));
          var hostDelim = hostDisp ? '$$' : '$';
          return hostDelim + hostTex + hostDelim;
        }
      }
    }
    return null;
  }

  function installKatexCopyHandler() {
    if (katexCopyBound || !global.document || typeof document.addEventListener !== 'function') return;
    katexCopyBound = true;
    document.addEventListener('copy', function (e) {
      if (!e || !e.clipboardData || typeof e.clipboardData.setData !== 'function') return;
      if (!global.getSelection) return;
      var sel = global.getSelection();
      var copied = extractKatexSelectionText(sel);
      if (copied == null) return;
      e.clipboardData.setData('text/plain', copied);
      e.preventDefault();
    });
  }
  installKatexCopyHandler();
  function notify(r) { if (!r || !r.ok) { UI.toast(r && r.reason || '操作未完成', 5000); return false; } return true; }
  function openPhysics(id) { Physics.state().lastLesson = id; Store.get().ui.physicsLesson = id; Subjects.select('physics'); Store.save(); App.go('physicsStudy'); }
  function openSubject(sid, id) {
    var api = SubjectLearning.get(sid); if (!api || !api.lesson(id)) return;
    api.state().lastLesson = id;
    var ui = Store.get().ui; ui.subjectLessons = ui.subjectLessons || {}; ui.subjectLessons[sid] = id; ui.studySubject = sid;
    Subjects.select(sid); Store.save(); App.go('subjectStudy');
  }
  function cardLink(sid, id) { var card = Subjects.card(sid, id); return card ? btn(card.nameCn, function () { openCard(sid, id); }) : null; }
  function openCourse(sid, id, kind) { UI.closeModal(); Subjects.select(sid); if (sid === 'physics') openPhysics(id); else if (sid !== 'english') openSubject(sid, id); else CourseUI.open((kind === 'materials' ? 'M:' : 'K:') + id); }
  function connections(sid, id) {
    var links = Subjects.connections(sid, id);
    return links.length ? detail('跨学科联系 · 理解同一方法的不同用途', links.map(function (link) {
      var c = Subjects.card(link.subject, link.id);
      return h('div.transfer-link', [h('strong', { text: link.title }), p(link.reason, 'hint'), c ? btn(Subjects.registry[link.subject].name + ' · ' + c.nameCn, function () { openCard(link.subject, link.id); }) : null]);
    })) : null;
  }
  var oldCard = Pages.kb.openCard;
  function openCard(sid, id) {
    if (sid === 'english') { oldCard(id); return; }
    var c = Subjects.card(sid, id); if (!c) return;
    var downstream = Subjects.cards(sid).filter(function (x) { return x.prereq.includes(id); });
    var box = UI.modal(c.nameCn, h('div.physics-prose', [
      p(Subjects.registry[sid].name + ' / ' + Subjects.moduleName(sid, c.module) + ' / ' + c.topic, 'hint'),
      p(c.what), h('h3', { text: '学完要能做到' }), h('ul', SubjectLearning.get(sid).lesson(id).objectives.map(function (s) { return h('li', { text: s }); })),
      p(c.formula, 'formula-box'), h('ul', c.rules.map(function (s) { return h('li', { text: s }); })),
      p('使用条件：' + c.conditions.join('；')),
      detail('易错点与相似概念', [p(c.typicalErrors.join('\n')), p(c.vsSimilar.map(function (v) { return v.name + '：' + v.diff; }).join('\n'))]),
      h('section.relation-section', [h('h3', { text: '先学这些' }), c.prereq.length ? h('div.btn-row', c.prereq.map(function (k) { return cardLink(sid, k); })) : p('本知识点可以作为起点。', 'hint')]),
      h('section.relation-section', [h('h3', { text: '它会用在哪里' }), downstream.length ? h('div.btn-row', downstream.map(function (x) { return cardLink(sid, x.id); })) : p('可结合综合题巩固。', 'hint')]),
      detail('横向关联', h('div.btn-row', c.related.map(function (k) { return cardLink(sid, k); }))),
      connections(sid, id),
      p('知识卡用于速查。讲解、示范、练习与进度都在同一门课程里。', 'hint'), btn('学习这一课', function () { openCourse(sid, id); }, true)
    ])); math(box);
  }
  var statusLabels = { new: '未开始', started: '学习中', done: '已完成学习', weak: '待巩固' };

  /* 模块 4：专题目录视图。Subjects.chapters / Subjects.getUnifiedLesson 由统一数据层提供，
     缺失、结构异常或抛错时一律降级为原有渲染，不抛错。 */
  function safeChapters(sid) {
    var fn = global.Subjects && global.Subjects.chapters;
    if (typeof fn !== 'function') return null;
    var raw;
    try { raw = fn(sid); } catch (e) { return null; }
    if (!Array.isArray(raw) || !raw.length) return null;
    var out = [];
    raw.forEach(function (ch, i) {
      if (!ch || typeof ch !== 'object') return;
      var sections = [];
      if (Array.isArray(ch.sections)) {
        ch.sections.forEach(function (sec) {
          if (!sec || typeof sec !== 'object') return;
          var ids = [];
          if (Array.isArray(sec.lessonIds)) {
            sec.lessonIds.forEach(function (id) { if (id != null) ids.push(String(id)); });
          }
          sections.push({ title: String(sec.title == null ? '' : sec.title), lessonIds: ids });
        });
      }
      out.push({ id: String(ch.id == null ? i : ch.id), title: String(ch.title == null ? '' : ch.title), sections: sections });
    });
    return out.length ? out : null;
  }
  function unifiedV3(sid, id) {
    if (global.Subjects && typeof global.Subjects.isUnifiedV3 === 'function') {
      return global.Subjects.isUnifiedV3(sid, id);
    }
    var fn = global.Subjects && global.Subjects.getUnifiedLesson;
    if (typeof fn !== 'function') return false;
    try {
      var lesson = fn(sid, id);
      return !!(lesson && lesson.isUnifiedV3 === true);
    } catch (e) { return false; }
  }
  function practiceVersionOf(sid, id) {
    if (!global.Subjects) return '';
    if (typeof global.Subjects.getPracticeVersion === 'function') return global.Subjects.getPracticeVersion(sid, id) || '';
    if (typeof global.Subjects.practiceVersion === 'function') return global.Subjects.practiceVersion(sid, id) || '';
    return '';
  }
  function deepBadge(sid, id) { return unifiedV3(sid, id) ? UI.badge('深度精讲', 'accent') : null; }
  function v4Mark(sid, id) {
    if (practiceVersionOf(sid, id) !== 'v4') return null;
    return h('span.v4-mark', { text: 'V4', title: 'V4 新标课程：全小节覆盖例题 · 考场化精练 · 按需分步提示' });
  }
  function v2Badge(sid, id) {
    if (practiceVersionOf(sid, id) !== 'v2') return null;
    var el = UI.badge('题库 v2', 'ok');
    el.title = '已完成多考点标注与防超纲静态编排';
    return el;
  }

  function catalog(kind) {
    var sid = Subjects.active(), s = Store.get();
    s.ui.libraryFilters = s.ui.libraryFilters || {};
    var key = sid + ':' + kind, f = s.ui.libraryFilters[key] || (s.ui.libraryFilters[key] = { module: '', topic: '', q: '', state: '', page: 1, all: false });
    if (sid === 'english' && kind === 'kb' && global.__kbFilter && (__kbFilter.module || __kbFilter.q)) {
      Object.assign(f, { module: __kbFilter.module || '', q: __kbFilter.q || '', topic: '', state: '', page: 1 });
      __kbFilter.module = ''; __kbFilter.q = '';
    }
    var allItems = Subjects.catalog(sid, kind), modules = Subjects.modules(sid), results = h('div.library-results');
    // 专题目录仅在统一数据层可用、且处于浏览态（未搜索/未按模块筛选）时启用。
    var chapters = kind === 'materials' ? null : safeChapters(sid);
    function chapterActive() {
      if (!chapters) return false;
      var ids = {};
      items.forEach(function (x) { ids[x.id] = true; });
      return chapters.some(function (ch) { return ch.sections.some(function (sec) { return sec.lessonIds.some(function (id) { return ids[id]; }); }); });
    }
    function paused(x) { return sid === 'english' && (kind === 'materials' ? x.source.type === 'listening' && s.settings.dailyListening !== true : !Engine.dailyKnowledgeEnabled(x.id)); }
    var items = allItems.filter(function (x) { return !paused(x); }), pausedItems = allItems.filter(paused);
    // Old saved filters must not make paused modules the default catalog.
    if (f.module && !items.some(function (x) { return x.module === f.module; }) && pausedItems.some(function (x) { return x.module === f.module; })) {
      f.module = ''; f.topic = ''; f.page = 1; f.all = false;
    }
    var pausedBody = h('div'), pausedPanel = pausedItems.length ? detail('已暂停内容', pausedBody) : null;
    var search = h('input', { type: 'search', placeholder: sid !== 'english' ? '搜索知识点、概念或公式…' : '搜索名称、知识点或内容…', 'aria-label': kind === 'kb' ? '搜索知识库' : '搜索课程' }); search.value = f.q;
    var select = UI.select([{ value: '', label: '全部学习状态' }].concat(Object.keys(statusLabels).map(function (k) { return { value: k, label: statusLabels[k] }; })), f.state, { 'aria-label': '学习状态' });
    function change(values) { Object.assign(f, values); Store.save(); draw(); drawPaused(); }
    function matches(x) {
      var query = f.q.trim().toLowerCase();
      if (f.state && Subjects.progress(sid, x.id, kind) !== f.state) return false;
      return !query || [x.id, x.title, x.topic, x.description, x.card && x.card.formula, x.card && x.card.rules.join(' ')].join(' ').toLowerCase().includes(query);
    }
    function itemRow(x) {
      var st = Subjects.progress(sid, x.id, kind), count = (x.source.question_ids || []).length;
      var deep = deepBadge(sid, x.id);
      var v4 = kind === 'materials' ? null : v4Mark(sid, x.id);
      var v2 = kind === 'materials' || v4 ? null : v2Badge(sid, x.id);
      var inline = [UI.badge(statusLabels[st], st === 'done' ? 'ok' : st === 'weak' ? 'warn' : '')];
      if (deep) inline.push(deep);
      if (v4) inline.push(v4);
      if (v2) inline.push(v2);
      var mins = kind === 'lessons' && typeof Subjects.estimatedMinutes === 'function' ? Subjects.estimatedMinutes(sid, x.id) : null;
      if (mins == null && kind !== 'kb' && sid !== 'english' && x.source && x.source.minutes) mins = x.source.minutes;
      inline.push(h('span.hint', { text: kind === 'kb' ? x.id : (mins != null ? mins + '分钟 · ' : '') + count + '道核心练习' }));
      return h('article.catalog-row', [h('div.catalog-row-main', [
        p(Subjects.moduleName(sid, x.module) + ' / ' + x.topic, 'catalog-eyebrow'), h('h3', { text: x.title }),
        p(x.description.slice(0, 95) + (x.description.length > 95 ? '…' : ''), 'catalog-description'),
        h('div.inline', inline)
      ]), btn(kind === 'kb' ? '查看知识卡' : st === 'new' ? '开始学习' : st === 'done' ? '回看课程' : '继续学习', function () { if (kind === 'kb') openCard(sid, x.id); else openCourse(sid, x.id, kind); }, kind !== 'kb')]);
    }
    function drawPaused() {
      if (!pausedPanel) return;
      var list = pausedItems.filter(matches), pages = Math.max(1, Math.ceil(list.length / 12));
      f.pausedPage = Math.max(1, Math.min(f.pausedPage || 1, pages));
      pausedPanel.querySelector('summary').textContent = '已暂停内容 · ' + list.length + ' 项';
      UI.clear(pausedBody);
      UI.append(pausedBody, [p('这些词汇或听力内容暂不放进默认学习路径。课程和原记录仍保留，可随时打开；这里按上方搜索词与学习状态筛选。', 'hint'),
        list.length ? h('div.catalog-list', list.slice((f.pausedPage - 1) * 12, f.pausedPage * 12).map(itemRow)) : p('没有匹配的暂停内容。', 'hint')]);
      if (pages > 1) {
        var prev = btn('暂停内容上一页', function () { change({ pausedPage: f.pausedPage - 1 }); }); prev.disabled = f.pausedPage <= 1;
        var next = btn('暂停内容下一页', function () { change({ pausedPage: f.pausedPage + 1 }); }); next.disabled = f.pausedPage >= pages;
        UI.append(pausedBody, h('div.pagination', [prev, p(f.pausedPage + ' / ' + pages, 'hint'), next]));
      }
      math(pausedBody);
    }
    function draw() {
      UI.clear(results);
      var crumb = h('nav.catalog-breadcrumb', { 'aria-label': '分类路径' }, [btn(Subjects.registry[sid].name, function () { change({ module: '', topic: '', all: false, page: 1 }); })]);
      if (f.module) UI.append(crumb, [h('span', { text: '/' }), btn(Subjects.moduleName(sid, f.module), function () { change({ topic: '', page: 1 }); })]);
      if (f.topic) UI.append(crumb, [h('span', { text: '/' }), h('strong', { text: f.topic })]);
      results.appendChild(crumb);
      // 模块 4：高考一轮专题 → 子专题 → 课，分专题显示完成进度；无 chapters 时走原渲染。
      // 专题块与原有模块筛选（module-grid）并列展示，搜索/状态/分页等原逻辑完全保留。
      if (chapterActive() && !f.all && !f.module && !f.topic && !(f.q || '').trim() && !f.state) {
        var byId = {};
        items.forEach(function (x) { byId[x.id] = x; });
        UI.append(results, p('按高考一轮专题编排，逐节展开；标签里是这一专题已完成 / 总课数。', 'hint'));
        var openedAny = false, chapterEntries = [];
        chapters.forEach(function (ch) {
          var chapterSections = [], total = 0, done = 0, deepCount = 0, v2Count = 0, v4Count = 0;
          ch.sections.forEach(function (sec) {
            var secItems = sec.lessonIds.map(function (id) { return byId[id]; }).filter(Boolean);
            if (!secItems.length) return;
            total += secItems.length;
            secItems.forEach(function (x) {
              if (Subjects.progress(sid, x.id, kind) === 'done') done++;
              if (unifiedV3(sid, x.id)) deepCount++;
              var pv = practiceVersionOf(sid, x.id);
              if (pv === 'v4') v4Count++;
              else if (pv === 'v2') v2Count++;
            });
            chapterSections.push(h('section.chapter-section', [
              h('h4.chapter-section-title', { text: sec.title }),
              h('div.catalog-list', secItems.map(itemRow))
            ]));
          });
          if (!chapterSections.length) return;
          var shouldOpen = false;
          if (!openedAny && done < total) { shouldOpen = true; openedAny = true; }
          chapterEntries.push({ ch: ch, sections: chapterSections, total: total, done: done, deepCount: deepCount, v2Count: v2Count, v4Count: v4Count, open: shouldOpen });
        });
        if (chapterEntries.length && !openedAny) chapterEntries[0].open = true;
        chapterEntries.forEach(function (entry) {
          var badges = [UI.badge('已完成 ' + entry.done + ' / ' + entry.total + ' 课', entry.done === entry.total ? 'ok' : '')];
          if (entry.v4Count) badges.unshift(h('span.v4-mark.is-count', { text: entry.v4Count + ' 节 V4', title: '本专题包含 V4 新标课程' }));
          if (entry.v2Count) badges.unshift(UI.badge(entry.v2Count + ' 节题库 v2', 'ok'));
          if (entry.deepCount) badges.unshift(UI.badge(entry.deepCount + ' 节深度精讲', 'accent'));
          UI.append(results, h('details.chapter-block', entry.open ? { open: true } : {}, [
            h('summary.chapter-summary', [
              h('h3', { text: entry.ch.title }),
              h('div.chapter-summary-badges', badges)
            ]),
            h('div.chapter-body', entry.sections)
          ]));
        });
        // 保留原有模块筛选与「按列表查看全部」入口。
        UI.append(results, [p('也可以先选一个模块，再按专题查看。', 'hint'), h('div.module-grid', modules.map(function (m, index) {
          var entries = items.filter(function (x) { return x.module === m.id; }), topics = Array.from(new Set(entries.map(function (x) { return x.topic; })));
          if (!entries.length) return null;
          return h('button.module-tile', { onclick: function () { change({ module: m.id, page: 1 }); }, 'aria-label': m.name + ' · ' + entries.length + '项' }, [
            h('span.module-number', { text: String(index + 1).padStart(2, '0') }), h('h3', { text: m.name }),
            p(topics.slice(0, 3).join(' · ') + (topics.length > 3 ? '…' : '')), h('span.hint', { text: topics.length + ' 个专题 · ' + entries.length + ' 项　→' })
          ]);
        })), btn('按列表查看全部 ' + items.length + ' 项', function () { change({ all: true, page: 1 }); })]);
        math(results);
        return;
      }
      var list = items.filter(function (x) {
        return !(f.module && x.module !== f.module || f.topic && x.topic !== f.topic) && matches(x);
      });
      if (!f.module && !f.q && !f.state && !f.all) {
        UI.append(results, [p(pausedItems.length ? '先选一个模块，再按专题查看。也可以搜索；已暂停内容在下方展开。' : '先选一个模块，再按专题查看。也可以直接搜索全部内容。', 'hint'), h('div.module-grid', modules.map(function (m, index) {
          var entries = items.filter(function (x) { return x.module === m.id; }), topics = Array.from(new Set(entries.map(function (x) { return x.topic; })));
          if (!entries.length) return null;
          return h('button.module-tile', { onclick: function () { change({ module: m.id, page: 1 }); }, 'aria-label': m.name + ' · ' + entries.length + '项' }, [
            h('span.module-number', { text: String(index + 1).padStart(2, '0') }), h('h3', { text: m.name }),
            p(topics.slice(0, 3).join(' · ') + (topics.length > 3 ? '…' : '')), h('span.hint', { text: topics.length + ' 个专题 · ' + entries.length + ' 项　→' })
          ]);
        })), btn('按列表查看全部 ' + items.length + ' 项', function () { change({ all: true, page: 1 }); })]);
        return;
      }
      if (f.module) {
        var topics = Array.from(new Set(items.filter(function (x) { return x.module === f.module; }).map(function (x) { return x.topic; })));
        UI.append(results, h('div.topic-tabs', [btn('全部专题', function () { change({ topic: '', page: 1 }); }, !f.topic)].concat(topics.map(function (t) { return btn(t, function () { change({ topic: t, page: 1 }); }, t === f.topic); }))));
      }
      var pages = Math.max(1, Math.ceil(list.length / 12)); f.page = Math.max(1, Math.min(f.page, pages));
      UI.append(results, p('找到 ' + list.length + ' 项 · 第 ' + f.page + ' / ' + pages + ' 页', 'hint'));
      if (!list.length) {
        UI.append(results, UI.empty('⌕', '没有找到匹配内容', '可以换一个关键词，或清空筛选。'));
      } else {
        UI.append(results, h('div.catalog-list', list.slice((f.page - 1) * 12, f.page * 12).map(itemRow)));
      }
      var prev = btn('上一页', function () { change({ page: f.page - 1 }); results.scrollIntoView({ block: 'start' }); }); prev.disabled = f.page <= 1;
      var next = btn('下一页', function () { change({ page: f.page + 1 }); results.scrollIntoView({ block: 'start' }); }); next.disabled = f.page >= pages;
      UI.append(results, h('div.pagination', [prev, p(f.page + ' / ' + pages, 'hint'), next]));
      math(results);
    }
    search.addEventListener('input', function () { change({ q: search.value, page: 1, pausedPage: 1 }); });
    select.addEventListener('change', function () { change({ state: select.value, page: 1, pausedPage: 1 }); });
    draw(); drawPaused();
    var title = kind === 'kb' ? '把知识串起来' : '一次，学清一个知识点';
    return h('div.library-page', [
      h('section.library-heading', [p(Subjects.registry[sid].name + ' / ' + (kind === 'kb' ? '知识库' : '课程内容'), 'catalog-eyebrow'), h('h2', { text: title }), p(kind === 'kb' ? '按模块和专题查找，沿前置与关联关系补齐理解。' : '每个知识点一门课：讲明白 → 看怎么用 → 自己做。今天、目录和路径共用学习进度。', 'hint')]),
      sid === 'english' && kind !== 'kb' ? h('div.topic-tabs', [btn('知识点课程', function () { s.ui.libraryKind = 'lessons'; Store.save(); App.rerender(); }, kind === 'lessons'), btn('篇章材料', function () { s.ui.libraryKind = 'materials'; Store.save(); App.rerender(); }, kind === 'materials')]) : null,
      h('div.library-toolbar', [search, select, btn('清空筛选', function () { search.value = ''; select.value = ''; change({ q: '', state: '', module: '', topic: '', all: false, page: 1, pausedPage: 1 }); })]), results, pausedPanel
    ]);
  }
  function partialRetryPanel(plan, opts) {
    if (!plan || !plan.eligible) return null;
    opts = opts || {};
    var forceFull = !!opts.initialForceFull;
    var busy = false;
    var panel = h('div.partial-retry-panel');
    var toggleBtnRef = null;

    function renderPanel() {
      UI.clear(panel);
      if (panel.classList) {
        panel.classList.toggle('is-full-mode', forceFull);
      }
      if (forceFull) {
        toggleBtnRef = h('button.btn.partial-retry-toggle', {
          type: 'button',
          text: '切回仅补失分点',
          disabled: busy ? 'disabled' : null,
          onclick: function () {
            if (busy) return;
            forceFull = false;
            renderPanel();
            if (typeof opts.onModeChange === 'function') opts.onModeChange(false);
          }
        });
        panel.appendChild(h('div.partial-retry-head', [
          h('div.partial-retry-head-main', [
            h('span.partial-retry-badge.is-full', { text: '整题重做模式' }),
            h('span.partial-retry-sub', { text: '将按整题重新评定全部 ' + plan.totalCount + ' 个要点（满分 ' + plan.fullMaxScore + ' 分）' })
          ]),
          toggleBtnRef
        ]));
        return;
      }

      toggleBtnRef = h('button.btn.partial-retry-toggle', {
        type: 'button',
        text: '改为整题重做',
        disabled: busy ? 'disabled' : null,
        onclick: function () {
          if (busy) return;
          forceFull = true;
          renderPanel();
          if (typeof opts.onModeChange === 'function') opts.onModeChange(true);
        }
      });

      var lockedList = h('ul.partial-retry-list.is-locked', plan.lockedItems.map(function (item) {
        var critText = formatMathText(String(item.criterion || ''), { unescapeNewlines: true, stripMarkdown: true });
        var hasPtsInText = /[（(]\s*\d+(?:\.\d+)?\s*分\s*[）)]/.test(critText);
        var ptsSuffix = (!hasPtsInText && item.total > 0) ? ('（' + item.total + ' 分）') : '';
        return h('li', [
          h('span.partial-retry-check', { text: '✓' }),
          h('span', { text: critText + ptsSuffix })
        ]);
      }));

      var promptItems = plan.pendingItems.filter(function (x) { return !!x.retryPrompt; });
      var noPromptCount = plan.pendingItems.length - promptItems.length;
      var pendingNodes = [];
      if (promptItems.length) {
        var itemsDom = promptItems.map(function (item) {
          var promptText = formatMathText(String(item.retryPrompt || ''), { unescapeNewlines: true, stripMarkdown: true });
          var ptsLabel = item.total > 0 ? ('（' + item.total + ' 分）') : '';
          return h('li', [
            h('span.partial-retry-bullet', { text: '•' }),
            h('span', { text: promptText + ptsLabel })
          ]);
        });
        if (noPromptCount > 0) {
          itemsDom.push(h('li', [
            h('span.partial-retry-bullet', { text: '•' }),
            h('span', { text: '另外还有 ' + noPromptCount + ' 个未通过要点，请对照上方题干一并补答。' })
          ]));
        }
        pendingNodes.push(h('ul.partial-retry-list.is-pending', itemsDom));
      } else {
        pendingNodes.push(p(
          '以上 ' + plan.lockedItems.length + ' 个要点上轮已拿满分，本轮免重写；请对照上方原题，仅补答其余 ' + plan.pendingItems.length + ' 个未通过部分。',
          'partial-retry-fallback-hint'
        ));
      }

      var prevAnsFormatted = plan.lastAnswer
        ? formatPreviewMath(plan.lastAnswer, { subject: opts.subject || '' }).text
        : '';
      var prevAnsNode = prevAnsFormatted
        ? h('details.study-details.partial-retry-prev-answer', [
            h('summary', { text: '查看我上轮作答（仅个人原文，不含答案与解析）' }),
            p(prevAnsFormatted, 'partial-retry-prev-text')
          ])
        : null;

      panel.appendChild(h('div.partial-retry-head', [
        h('div.partial-retry-head-main', [
          h('span.partial-retry-badge', { text: '定向补答 · 已过 ' + plan.lockedItems.length + ' / ' + plan.totalCount + ' 项' }),
          h('span.partial-retry-sub', { text: '免重写已过要点 · 本次补答共 ' + plan.pendingScore + ' 分' })
        ]),
        toggleBtnRef
      ]));
      panel.appendChild(h('div.partial-retry-section', [
        h('div.partial-retry-label.is-locked', { text: '上轮已过（免重写）' }),
        lockedList
      ]));
      panel.appendChild(h('div.partial-retry-section', [
        h('div.partial-retry-label.is-pending', { text: '本次只需补答（共 ' + plan.pendingScore + ' 分，独立判过）' })
      ].concat(pendingNodes)));
      if (prevAnsNode) panel.appendChild(prevAnsNode);
      math(panel);
    }

    renderPanel();
    panel.isForceFull = function () { return !!forceFull; };
    panel.setBusy = function (flag) {
      busy = !!flag;
      if (toggleBtnRef) toggleBtnRef.disabled = busy;
    };
    return panel;
  }
  function feedbackFlow(opts) {
    opts = opts || {};
    var statusCls = opts.correct === true ? '.is-correct' : (opts.correct === false ? '.is-wrong' : '.is-neutral');
    var headActions = Array.isArray(opts.headActions) ? opts.headActions.filter(Boolean) : [];
    var head = h('div.ai-grading-head', [
      h('div.ai-grading-head-main', [
        h('strong.fb-verdict-title', { text: opts.headTitle || '' }),
        opts.scoreNode || null,
        opts.hintNote ? h('span.fb-hint-note', { text: opts.hintNote }) : null
      ]),
      headActions.length ? h('div.ai-grading-head-actions', headActions) : null
    ]);
    var compareBlock = (global.QuestionFollowup && typeof QuestionFollowup.buildCompareBlock === 'function')
      ? QuestionFollowup.buildCompareBlock(opts, { formatPreviewMath: formatPreviewMath, formatMathText: formatMathText, renderRichParagraph: renderRichParagraph })
      : null;
    if (!compareBlock && !(global.QuestionFollowup && typeof QuestionFollowup.buildCompareBlock === 'function')) {
      var myText = String(opts.myAnswer || ''), stdText = String(opts.stdAnswer || '');
      var showMy = !!(myText && opts.showMy !== false);
      var showStd = !!(stdText && (opts.showStd !== undefined ? opts.showStd : opts.correct !== true));
      if (showMy || showStd) {
        compareBlock = h('div.fb-answer-compare', [
          showMy ? h('span.fb-ans-pair', [h('span.fb-ans-label', { text: opts.myLabel || '我的作答：' }), h('span.fb-ans-chip' + (opts.correct === false ? '.is-wrong' : '.is-neutral'), { text: myText })]) : null,
          showStd ? h('span.fb-ans-pair', [h('span.fb-ans-label', { text: '标准答案：' }), h('span.fb-ans-chip.is-ok', { text: stdText })]) : null
        ]);
      }
    }
    var primaryNodes = Array.isArray(opts.solutionNodes) ? opts.solutionNodes.filter(Boolean) : [];
    var aiSuppNode = opts.aiSuppNode || null;
    var headingText = opts.solutionHeading || '解析与标准解答';
    var sectionNode = null, toggleBtn = null;
    if (primaryNodes.length || aiSuppNode) {
      var suppDetails = aiSuppNode ? h('details.fb-ai-supp-details', [h('summary', { text: '查看 AI 补充解答' }), h('div.fb-ai-supp-body', [aiSuppNode])]) : null;
      sectionNode = h('div.fb-solution-section', [h('div.fb-section-label', { text: headingText }), primaryNodes.length ? h('div.fb-solution-body', primaryNodes) : null, suppDetails]);
      if (opts.correct === true && opts.collapseSolutionWhenCorrect !== false) {
        sectionNode.hidden = true;
        if (sectionNode.setAttribute) sectionNode.setAttribute('hidden', '');
        var expanded = false;
        toggleBtn = h('button.fb-inline-action.fb-sol-toggle', {
          type: 'button', 'aria-expanded': 'false', text: '查看' + headingText,
          onclick: function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            expanded = !expanded;
            sectionNode.hidden = !expanded;
            if (expanded) { if (sectionNode.removeAttribute) sectionNode.removeAttribute('hidden'); math(sectionNode); }
            else if (sectionNode.setAttribute) sectionNode.setAttribute('hidden', '');
            toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
            toggleBtn.textContent = expanded ? '收起解析' : ('查看' + headingText);
          }
        });
      }
    }
    var leading = (toggleBtn ? [toggleBtn] : []).concat(Array.isArray(opts.footerActions) ? opts.footerActions.filter(Boolean) : []);
    var fp = opts.followupParts || null;
    var footerNode = null;
    if (fp && fp.followupNode) {
      if (typeof fp.appendLeading === 'function') leading.forEach(function (n) { fp.appendLeading(n); });
      footerNode = fp.followupNode;
    } else if (leading.length) {
      footerNode = h('div.fb-footer-bar', leading);
    }
    var preNodes = Array.isArray(opts.preCompareNodes) ? opts.preCompareNodes : [];
    return h('div' + (opts.extraCls || '') + '.fb-flow' + statusCls, [head].concat(preNodes, [compareBlock, opts.rubricBlock || null, sectionNode, opts.afterSolutionNode || null, footerNode]));
  }

  function aiGradingCard(q, aiGrading, value, correct, extraNodes, cardOpts) {
    cardOpts = cardOpts || {};
    var g = aiGrading || {}, isLocalExact = !!(g.gradingSource === 'local-exact' || g.localExact);
    var isOpenQ = !!(q && q.type === 'open');
    var pr = (isOpenQ && g.partialRetry && g.partialRetry.mode === 'partial') ? g.partialRetry : null;
    var sc = isOpenQ ? g.score : null;
    var pct = sc && sc.total > 0 ? (sc.percentage != null ? sc.percentage : Math.round(sc.earned / sc.total * 100)) : null;
    var headTitle = pr ? (correct ? '✓ 定向补答已通关' : '✗ 补答仍有缺口') : (correct ? '✓ 回答正确' : '✗ 回答有误');
    var scoreNode = sc && sc.total > 0 ? h('span.ai-grading-score', { text: (pr ? '合并得分：' : '得分：') + sc.earned + ' / ' + sc.total + ' 分（' + pct + '%）' }) : null;
    var prSummary = (pr && pr.pendingScore && pr.pendingScore.total > 0)
      ? p('本次补答得分：' + pr.pendingScore.earned + ' / ' + pr.pendingScore.total + ' 分（' + pr.pendingScore.percentage + '%） · 沿用上轮已过 ' + pr.lockedScore + ' 分', 'hint')
      : null;
    var rubricItems = Array.isArray(g.rubric_results) ? g.rubric_results : [];
    var rubricBlock = rubricItems.length ? h('div.fb-rubric-section', [
      h('div.fb-section-label', { text: isOpenQ ? '得分点明细' : '评分细则核对' }),
      h('ul.ai-rubric-list', rubricItems.map(function (item) {
        var isCarried = item.carriedOver === true;
        var tagCls = isCarried ? 'carried' : (item.status === 'hit' ? 'hit' : (item.status === 'partial' ? 'partial' : 'miss'));
        var tagText = isCarried ? '上轮已过' : (isOpenQ ? (item.status === 'hit' ? '已得分' : (item.status === 'partial' ? '部分得分' : '未得分')) : (item.status === 'hit' ? '符合' : (item.status === 'partial' ? '部分符合' : '缺失')));
        var ptsText = (isOpenQ && item.earned != null && item.total != null) ? ('（' + item.earned + '/' + item.total + ' 分）') : '';
        var critText = formatMathText(String(item.criterion || ''), { unescapeNewlines: true, stripMarkdown: true });
        var cmtVal = (!isCarried && item.comment) ? formatMathText(String(item.comment), { unescapeNewlines: true, stripMarkdown: true }) : '';
        return h('li' + (isCarried ? '.is-carried-over' : ''), [h('span.ai-rubric-tag.' + tagCls, { text: tagText }), h('span', { text: critText + ptsText + (cmtVal ? (' — ' + cmtVal) : '') })]);
      }))
    ]) : null;
    var cleanExtras = Array.isArray(extraNodes) ? extraNodes.filter(Boolean) : [];
    var primarySolNodes = cleanExtras.length ? cleanExtras.slice() : (g.solution ? [renderSolutionNodes(g.solution)].filter(Boolean) : []);
    var aiSuppNode = (cleanExtras.length && g.solution && !isLocalExact) ? renderSolutionNodes(g.solution) : null;
    var rawStdAns = g.standard_answer || (q && (q.answer || q.answer_id)) || '';
    var stdAns = rawStdAns ? formatMathText(rawStdAns, { unescapeNewlines: true, stripMarkdown: true }) : '';
    var cardSubj = (q && q.subject) || (global.Subjects && typeof Subjects.active === 'function' ? Subjects.active() : '');
    var myAnsText = value ? formatPreviewMath(value, { subject: cardSubj }).text : '';
    var resolvedBlanks = null;
    if (!isOpenQ) {
      if (Array.isArray(g.blank_results) && g.blank_results.length >= 2) {
        resolvedBlanks = g.blank_results;
      } else if (myAnsText && stdAns && global.QuestionFollowup && typeof QuestionFollowup.deriveFallbackBlankResults === 'function') {
        resolvedBlanks = QuestionFollowup.deriveFallbackBlankResults(myAnsText, stdAns, !!correct);
      }
    }
    var resolvedMistakes = (isOpenQ && Array.isArray(g.mistake_spans) && g.mistake_spans.length) ? g.mistake_spans : null;
    var resolvedMissing = (isOpenQ && Array.isArray(g.missing_steps) && g.missing_steps.length) ? g.missing_steps : null;
    var hwPreviewNode = (cardOpts.handwritingId && global.HandwritingPad && typeof HandwritingPad.renderSubmittedPreview === 'function')
      ? HandwritingPad.renderSubmittedPreview(cardOpts.handwritingId, { onEditTextRegrade: cardOpts.onEditTextRegrade, onEditInkRegrade: cardOpts.onEditInkRegrade })
      : null;
    var myAnsLabel = hwPreviewNode ? (pr ? 'AI 识别到的本次补答：' : 'AI 识别到的作答：') : (pr ? '本次补答作答：' : '我的作答：');
    return feedbackFlow({
      extraCls: '.ai-grading-card', correct: !!correct, subject: cardSubj, headTitle: headTitle, scoreNode: scoreNode,
      hintNote: cardOpts.hintNote || '', headActions: cardOpts.headActions, preCompareNodes: [prSummary, hwPreviewNode],
      myLabel: myAnsLabel, myAnswer: myAnsText, showMy: !!(myAnsText && !cardOpts.hideMyAnswer),
      blankResults: !cardOpts.hideMyAnswer ? resolvedBlanks : null,
      mistakeSpans: !cardOpts.hideMyAnswer ? resolvedMistakes : null,
      missingSteps: !cardOpts.hideMyAnswer ? resolvedMissing : null,
      stdAnswer: stdAns, showStd: !correct && !!stdAns, rubricBlock: rubricBlock,
      solutionNodes: primarySolNodes, aiSuppNode: aiSuppNode,
      collapseSolutionWhenCorrect: cardOpts.collapseSolutionWhenCorrect,
      followupParts: cardOpts.followupParts,
      footerActions: cardOpts.footerActions, afterSolutionNode: cardOpts.afterSolutionNode
    });
  }
  function buildRegradeDrawer(opts) {
    opts = opts || {};
    var box = h('div.hw-inline-regrade', { hidden: 'hidden' });
    var errBox = h('div.ai-grading-error', { hidden: 'hidden' });
    var busy = false;
    var activePad = null;

    function closeDrawer() {
      if (busy) return;
      box.hidden = true;
      if (box.setAttribute) box.setAttribute('hidden', '');
      UI.clear(box);
      activePad = null;
    }

    function openTextRegrade() {
      if (busy) return;
      UI.clear(box);
      UI.clear(errBox);
      errBox.hidden = true;
      if (errBox.setAttribute) errBox.setAttribute('hidden', '');
      var isOpen = opts.question && opts.question.type === 'open';
      var ta = h(isOpen ? 'textarea' : 'input', isOpen
        ? { rows: 4, 'aria-label': '修正识别后的作答文字', placeholder: '修改 AI 认错的符号或文字后重新批改' }
        : { type: 'text', 'aria-label': '修正识别后的作答文字', placeholder: '修改 AI 认错的符号或文字后重新批改' });
      ta.value = String(opts.currentAnswer || '');
      if (isOpen) bindAutoGrowTextarea(ta, { minHeight: 96, maxHeight: 260 });
      var preview = createMathPreview(ta, { subject: opts.subject || '' });
      var submitBtn = btn('用修正文字重新批改', null, true);
      var cancelBtn = btn('收起', closeDrawer, false);

      function doSubmit() {
        if (busy) return;
        var val = String(ta.value || '').trim();
        if (!val) {
          aiGradingError(errBox, { reason: '请先输入修正后的作答内容。' }, doSubmit);
          return;
        }
        busy = true;
        submitBtn.disabled = true;
        submitBtn.textContent = '重新批改中…';
        cancelBtn.disabled = true;
        ta.disabled = true;
        errBox.hidden = true;
        if (errBox.setAttribute) errBox.setAttribute('hidden', '');
        Promise.resolve()
          .then(function () { return opts.onSubmitRegrade({ text: val, handwritingImage: '', handwritingId: opts.handwritingId || '' }); })
          .then(function (res) {
            if (res && res.ok) return;
            aiGradingError(errBox, res || { message: '重新批改失败，请稍后重试。' }, doSubmit);
          })
          .catch(function (err) {
            aiGradingError(errBox, { retryable: true, message: '重新批改异常：' + ((err && err.message) || String(err || '未知错误')) }, doSubmit);
          })
          .then(function () {
            busy = false;
            if (submitBtn.isConnected) {
              submitBtn.disabled = false;
              submitBtn.textContent = '用修正文字重新批改';
              cancelBtn.disabled = false;
              ta.disabled = false;
            }
          });
      }
      submitBtn.onclick = doSubmit;
      box.appendChild(h('p.hw-inline-regrade-title', { text: '改字重评（修正 AI 认错的数字、符号或文字后重新评判）' }));
      box.appendChild(ta);
      if (preview) box.appendChild(preview);
      box.appendChild(h('div.btn-row', [submitBtn, cancelBtn]));
      box.appendChild(errBox);
      box.hidden = false;
      if (box.removeAttribute) box.removeAttribute('hidden');
      if (typeof ta.focus === 'function') try { ta.focus(); } catch (e) {}
    }

    function openInkRegrade() {
      if (busy || !global.HandwritingPad || typeof HandwritingPad.create !== 'function') return;
      UI.clear(box);
      UI.clear(errBox);
      errBox.hidden = true;
      if (errBox.setAttribute) errBox.setAttribute('hidden', '');
      var submitBtn = btn('重新交图批改', null, true);
      var cancelBtn = btn('收起', closeDrawer, false);
      function doSubmitInk() {
        if (busy || !activePad) return;
        var sub = activePad.exportSubmission();
        if (!sub || !sub.imageDataUrl) {
          aiGradingError(errBox, { reason: '画布为空，请先写下或修改你的笔迹后再提交。' }, doSubmitInk);
          return;
        }
        busy = true;
        submitBtn.disabled = true;
        submitBtn.textContent = '重新看图批改中…';
        cancelBtn.disabled = true;
        activePad.setDisabled(true);
        errBox.hidden = true;
        if (errBox.setAttribute) errBox.setAttribute('hidden', '');
        Promise.resolve()
          .then(function () {
            var waitHw = sub.savePromise ? Promise.resolve(sub.savePromise).catch(function () { return false; }) : Promise.resolve(true);
            return Promise.all([
              waitHw,
              opts.onSubmitRegrade({
                text: '',
                handwritingImage: sub.imageDataUrl,
                handwritingImages: Array.isArray(sub.images) && sub.images.length ? sub.images : [sub.imageDataUrl],
                handwritingId: sub.handwritingId
              })
            ]);
          })
          .then(function (pair) {
            var hwOk = pair[0] !== false;
            var res = pair[1];
            if (res && res.ok) {
              if (!hwOk && global.UI && typeof UI.toast === 'function') UI.toast('重新批改已完成，但手写原图本机保存失败');
              return;
            }
            aiGradingError(errBox, res || { message: '重新批改失败，请稍后重试。' }, doSubmitInk);
          })
          .catch(function (err) {
            aiGradingError(errBox, { retryable: true, message: '重新批改异常：' + ((err && err.message) || String(err || '未知错误')) }, doSubmitInk);
          })
          .then(function () {
            busy = false;
            if (submitBtn.isConnected) {
              submitBtn.disabled = false;
              submitBtn.textContent = '重新交图批改';
              cancelBtn.disabled = false;
              if (activePad) activePad.setDisabled(false);
            }
          });
      }
      activePad = HandwritingPad.create({
        draftKey: 'regrade:' + (opts.handwritingId || Date.now().toString(36)),
        subject: opts.subject || '',
        questionType: (opts.question && opts.question.type) || 'open',
        stem: (opts.question && (opts.question.prompt || opts.question.stem)) || '',
        standardAnswer: (opts.question && (opts.question.answer || opts.question.answer_id)) || '',
        rubric: (opts.question && Array.isArray(opts.question.rubric)) ? opts.question.rubric : null,
        blanks: opts.blanks || null,
        initialRecordId: opts.handwritingId || '',
        initialMode: 'handwrite',
        onSubmit: doSubmitInk
      });
      submitBtn.onclick = doSubmitInk;
      box.appendChild(h('p.hw-inline-regrade-title', { text: '改笔迹重评（已载入原手写笔画，擦改潦草处后直接重新交图批改）' }));
      box.appendChild(activePad.el);
      box.appendChild(h('div.btn-row', [submitBtn, cancelBtn]));
      box.appendChild(errBox);
      box.hidden = false;
      if (box.removeAttribute) box.removeAttribute('hidden');
    }

    return {
      container: box,
      openTextRegrade: openTextRegrade,
      openInkRegrade: openInkRegrade,
      close: closeDrawer
    };
  }
  function aiGradingError(box, errRes, onRetry, onBeforeSettings) {
    if (!box) return;
    UI.clear(box);
    box.hidden = false;
    if (box.removeAttribute) box.removeAttribute('hidden');
    box.setAttribute('role', 'alert');
    box.appendChild(p((errRes && (errRes.message || errRes.reason)) || 'AI 批改失败，作答草稿已保留，请重试。'));
    var actions = [];
    if (errRes && errRes.needConfig) {
      actions.push(btn('前往设置配置 AI', function () {
        if (onBeforeSettings) onBeforeSettings();
        App.go('settings', { focus: 'ai' });
      }, true));
    }
    if (onRetry) {
      actions.push(btn('重试 AI 批改', onRetry, !(errRes && errRes.needConfig)));
    }
    box.appendChild(h('div.ai-grading-error-actions', actions));
  }
  function masterySummaryBox(sid, kid, responses) {
    var respList = Object.keys(responses || {}).map(function (k) { return responses[k]; }).filter(Boolean);
    var objList = respList.filter(function (r) { return typeof r.correct === 'boolean'; });
    var objRight = objList.filter(function (r) { return r.correct; }).length;
    var objPct = objList.length ? Math.round(objRight / objList.length * 100) : null;
    var aiEarned = 0, aiTotal = 0;
    respList.forEach(function (r) {
      var isOpenResp = r && (r.type === 'open' || (r.snapshot && r.snapshot.type === 'open'));
      var sc = isOpenResp && r.aiGrading && r.aiGrading.score;
      if (sc && typeof sc.total === 'number' && sc.total > 0 && typeof sc.earned === 'number') {
        aiEarned += sc.earned;
        aiTotal += sc.total;
      }
    });
    var m = global.Mastery && Mastery.byKnowledge ? Mastery.byKnowledge(sid, kid) : null;
    var star = global.StarMap && StarMap.starInfo ? StarMap.starInfo(sid, kid) : null;
    var starLabels = { lit: '已点亮（已具备独立掌握证据）', glimmer: '微光积累中', dark: '尚未点亮', dormant: '休眠（旧版课程）' };
    var nodes = [
      p(objList.length ? ('本轮练习正确率：' + objRight + ' / ' + objList.length + ' 题（' + objPct + '%）') : '本轮练习正确率：暂无可统计客观批改题'),
      objPct != null ? h('div.mastery-mini-bar', [
        h('i.mastery-mini-fill' + (objPct >= 80 ? '.is-strong' : objPct >= 50 ? '.is-mid' : '.is-weak'), { style: { width: objPct + '%' } })
      ]) : null,
      aiTotal > 0 ? p('本轮大题得分：' + aiEarned + ' / ' + aiTotal + ' 分（' + Math.round(aiEarned / aiTotal * 100) + '%）') : null
    ];
    if (star || m) {
      var stText = star ? (starLabels[star.state] || star.state) : '未计算';
      var evText = m && m.samples ? (' · 累计独立证据 ' + m.correct + ' / ' + m.samples + ' 题（' + m.accuracy + '%）') : ' · 暂无独立首次证据';
      nodes.push(p('知识点熟练度（星图）：' + stText + evText + (star && star.need ? ' · ' + star.need : '')));
    }
    if (global.App && App.go && (global.Pages && Pages.mastery)) {
      nodes.push(h('div.btn-row', [btn('查看掌握度星图', function () { App.go('mastery'); })]));
    }
    return h('div.lesson-completion-mastery', nodes);
  }
  function completionActions(onReview, reviewLabel) {
    if (global.FocusMode && typeof FocusMode.isActive === 'function' && FocusMode.isActive() && typeof FocusMode.renderCompletionActions === 'function') {
      var custom = FocusMode.renderCompletionActions({
        onReview: onReview,
        reviewLabel: reviewLabel || '回看讲解'
      });
      if (custom) return custom;
    }
    if (global.TransitionScenes && typeof TransitionScenes.renderCompletionActions === 'function') {
      return TransitionScenes.renderCompletionActions({
        isFocus: false,
        onReview: onReview,
        reviewLabel: reviewLabel || '回看讲解'
      });
    }
    return h('div.btn-row.science-completion-actions', [
      btn('返回今日任务', function () { App.go('today'); }, true),
      btn(reviewLabel || '回看讲解', onReview)
    ]);
  }

  function renderLessonCompletion(opts) {
    if (global.TransitionScenes && typeof TransitionScenes.renderLessonCompletion === 'function') {
      return TransitionScenes.renderLessonCompletion(opts);
    }
    opts = opts || {};
    return h('div.science-completion', [h('article.science-completion-panel', [
      h('h2', { text: (opts.isReview ? '复习完成' : '本课完成') }),
      p(opts.title || '', 'science-completion-course'),
      completionActions(opts.onReview, opts.reviewLabel || '回看讲解')
    ])]);
  }
  /* ------------------------------------------------------------------ *
   * 大题「对照看题」双机制：
   * 1. 顶部自动题干对照吸顶条（#questionStemDock）：写长题滚过原题干时自动贴顶展示，
   *    支持折叠/展开、一键回题首、点击查看配图灯箱、与侧滑抽屉/专注模式同频让位；
   * 2. 宽屏「左右对照」分栏模式：左栏 sticky 锁定题干+配图+定向补答要点，右栏畅写，
   *    打开草稿纸/问 AI 导致可用宽度不足时自动无痛回退单列 + 吸顶条。
   * ------------------------------------------------------------------ */
  var SPLIT_PREF_KEY = 'gk.question.splitMode.v1';
  var SPLIT_MIN_VIEW_WIDTH = 980;
  var activeStemDockCleanup = null;
  var activeStemDockUpdate = null;

  function loadSplitPref() {
    try {
      return !!(global.localStorage && global.localStorage.getItem(SPLIT_PREF_KEY) === 'split');
    } catch (e) { return false; }
  }

  function saveSplitPref(enabled) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SPLIT_PREF_KEY, enabled ? 'split' : 'stack');
      }
    } catch (e) {}
  }

  function createSplitToggleBtn(opts) {
    opts = opts || {};
    var on = loadSplitPref();
    return h('button.question-split-toggle' + (on ? '.is-active' : ''), {
      type: 'button',
      'data-split-toggle': '1',
      'aria-pressed': on ? 'true' : 'false',
      title: '宽屏下切换「左题右答」对照作答，写再长也不用上下翻找题目',
      text: on ? '退出对照' : '左右对照'
    });
  }

  function cleanupQuestionDock() {
    activeStemDockUpdate = null;
    if (typeof activeStemDockCleanup === 'function') {
      var fn = activeStemDockCleanup;
      activeStemDockCleanup = null;
      try { fn(); } catch (e) {}
    } else if (global.document && document.getElementById) {
      var stale = document.getElementById('questionStemDock');
      if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    }
  }

  function syncQuestionStemDock() {
    if (typeof activeStemDockUpdate === 'function') {
      try { activeStemDockUpdate(); } catch (e) {}
    }
  }

  function stripCloneIds(node) {
    if (!node || node.nodeType !== 1) return;
    if (typeof node.removeAttribute === 'function') node.removeAttribute('id');
    if (node.querySelectorAll) {
      var withIds = node.querySelectorAll('[id]');
      for (var i = 0; i < withIds.length; i++) {
        if (withIds[i] && typeof withIds[i].removeAttribute === 'function') {
          withIds[i].removeAttribute('id');
        }
      }
    }
  }

  function cloneCleanNode(el) {
    if (!el || typeof el.cloneNode !== 'function') return null;
    var cloned = el.cloneNode(true);
    stripCloneIds(cloned);
    return cloned;
  }

  function attachQuestionStemDock(root) {
    cleanupQuestionDock();
    if (!root || !root.querySelectorAll || !global.document || !document.body) return;
    var questions = Array.from(root.querySelectorAll('[data-stem-dock-question="1"]')).filter(function (qEl) {
      if (qEl && typeof qEl.closest === 'function' && qEl.closest('.chinese-dual-classroom')) return false;
      return !!(qEl && qEl.querySelector && qEl.querySelector('.question-stem-pane') && qEl.querySelector('.question-work-pane'));
    });
    if (!questions.length) return;

    var splitEnabled = loadSplitPref(), dockCollapsed = false, activeQ = null, populatedQ = null, populatedSig = '', activeCanSplit = false;
    var rafId = 0, layoutTimers = [], bodyObserver = null, dockResizeObs = null;
    var lastDockVisible = false, lastDockTop = '', lastDockLeft = '', lastDockWidth = '', lastLayoutSig = '';
    var cachedTopbar = null, cachedFocusBar = null;
    var metricsValid = false, cachedInFocus = null, cachedBaseTop = 12, cachedFocusBarBox = null, cachedMetrics = [];
    var qItems = questions.map(function (qNode) {
      return qNode ? { qEl: qNode, stemPane: qNode.querySelector && qNode.querySelector('.question-stem-pane'), workPane: qNode.querySelector && qNode.querySelector('.question-work-pane') } : null;
    }).filter(Boolean);

    function setHidden(el, hide) {
      if (!el) return;
      el.hidden = !!hide;
      if (el.setAttribute) { if (hide) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); }
    }
    function readWinScrollY() {
      if (typeof global.scrollY === 'number' && isFinite(global.scrollY)) return global.scrollY;
      if (typeof global.pageYOffset === 'number' && isFinite(global.pageYOffset)) return global.pageYOffset;
      var de = document && document.documentElement;
      return (de && typeof de.scrollTop === 'number') ? de.scrollTop : 0;
    }
    function readStemContentSig(stemPane) {
      if (!stemPane) return '';
      var hasPartial = !!(stemPane.querySelector && stemPane.querySelector('.partial-retry-panel:not(.is-full-mode) .partial-retry-list.is-pending, .partial-retry-panel:not(.is-full-mode) .partial-retry-fallback-hint'));
      var hasKatex = !!(stemPane.querySelector && stemPane.querySelector('.katex'));
      return (hasPartial ? '1' : '0') + '|' + (hasKatex ? '1' : '0') + '|' + (stemPane.childNodes ? stemPane.childNodes.length : 0);
    }

    var titleEl = h('span.question-stem-dock-title', { text: '对照题干' });
    var splitBtn = h('button.question-stem-dock-btn.is-split', { type: 'button', text: '左右对照', title: '切为左题右答并排对照', onclick: function () { setSplitMode(true); } });
    var collapseBtn = h('button.question-stem-dock-btn', { type: 'button', text: '收起', 'aria-expanded': 'true', onclick: function () { dockCollapsed = !dockCollapsed; syncCollapseUi(); } });
    var jumpBtn = h('button.question-stem-dock-btn', {
      type: 'button', text: '回题首 ↑', title: '滚动回到本题题干开头',
      onclick: function () {
        if (activeQ && typeof activeQ.scrollIntoView === 'function') {
          try { activeQ.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { activeQ.scrollIntoView(); }
        }
      }
    });
    var dockHead = h('div.question-stem-dock-head', [
      h('div.question-stem-dock-head-left', [h('span.question-stem-dock-dot', { 'aria-hidden': 'true' }), titleEl]),
      h('div.question-stem-dock-actions', [splitBtn, collapseBtn, jumpBtn])
    ]);
    var dockBody = h('div.question-stem-dock-body');
    var dockEl = h('aside#questionStemDock.question-stem-dock', { hidden: 'hidden', role: 'region', 'aria-label': '当前大题题干对照' }, [dockHead, dockBody]);
    dockEl.hidden = true;
    document.body.appendChild(dockEl);

    function syncCollapseUi() {
      if (dockEl.classList) dockEl.classList.toggle('is-collapsed', dockCollapsed);
      setHidden(dockBody, dockCollapsed);
      collapseBtn.textContent = dockCollapsed ? '展开题干' : '收起';
      collapseBtn.setAttribute('aria-expanded', dockCollapsed ? 'false' : 'true');
    }
    function hideDock() {
      if (!lastDockVisible && dockEl.hidden) return;
      lastDockVisible = false; setHidden(dockEl, true);
    }
    function showDock() {
      if (lastDockVisible && !dockEl.hidden) return;
      lastDockVisible = true; setHidden(dockEl, false);
    }
    function computeAvailableWidth() {
      var viewEl = document.getElementById && document.getElementById('view');
      var vr = viewEl && viewEl.getBoundingClientRect ? viewEl.getBoundingClientRect() : null;
      return (vr && vr.width > 120) ? vr.width : (global.innerWidth || 1280);
    }
    function computeStickyTop() {
      if (document.body && document.body.classList && document.body.classList.contains('focus-mode-active')) return 14;
      var topbar = document.querySelector && document.querySelector('.topbar');
      var tr = topbar && topbar.getBoundingClientRect ? topbar.getBoundingClientRect() : null;
      return tr && tr.bottom > 0 ? Math.round(tr.bottom) + 10 : 14;
    }
    function triggerHandwritingRedraw() {
      if (!global.HandwritingPad || typeof global.requestAnimationFrame !== 'function') return;
      global.requestAnimationFrame(function () {
        try {
          if (typeof HandwritingPad.redrawAllMounted === 'function') HandwritingPad.redrawAllMounted();
          else if (typeof HandwritingPad.getActiveInstance === 'function') {
            var activePad = HandwritingPad.getActiveInstance();
            if (activePad && typeof activePad.redraw === 'function') activePad.redraw();
          }
        } catch (e) {}
      });
    }

    function applySplitLayout(force) {
      var canSplit = computeAvailableWidth() >= SPLIT_MIN_VIEW_WIDTH;
      activeCanSplit = canSplit;
      var effectiveSplit = !!(splitEnabled && canSplit), stickyTop = computeStickyTop();
      var layoutSig = (canSplit ? 1 : 0) + '|' + (effectiveSplit ? 1 : 0) + '|' + (splitEnabled ? 1 : 0) + '|' + stickyTop;
      if (!force && layoutSig === lastLayoutSig) return;
      lastLayoutSig = layoutSig;
      var pageWrappers = [];
      for (var i = 0; i < questions.length; i++) {
        var qEl = questions[i];
        if (!qEl || !qEl.classList) continue;
        qEl.classList.toggle('is-split-compare', effectiveSplit);
        qEl.classList.toggle('is-split-requested', splitEnabled);
        qEl.classList.toggle('is-split-compact', !!(splitEnabled && !canSplit));
        if (qEl.style && typeof qEl.style.setProperty === 'function') qEl.style.setProperty('--stem-sticky-top', stickyTop + 'px');
        var toggleBtns = qEl.querySelectorAll ? qEl.querySelectorAll('[data-split-toggle="1"]') : [];
        for (var j = 0; j < toggleBtns.length; j++) {
          var tb = toggleBtns[j];
          tb.classList && tb.classList.toggle('is-active', effectiveSplit);
          tb.setAttribute && tb.setAttribute('aria-pressed', effectiveSplit ? 'true' : 'false');
          tb.textContent = effectiveSplit ? '退出对照' : '左右对照';
          setHidden(tb, !canSplit);
        }
        if (qEl.closest) {
          var host = qEl.closest('.science-study, .course-study, .library-page');
          if (host && pageWrappers.indexOf(host) < 0) pageWrappers.push(host);
          var player = qEl.closest('.unified-lesson-player');
          if (player && pageWrappers.indexOf(player) < 0) pageWrappers.push(player);
        }
      }
      for (var w = 0; w < pageWrappers.length; w++) {
        if (pageWrappers[w] && pageWrappers[w].classList) pageWrappers[w].classList.toggle('has-split-question', effectiveSplit);
      }
      setHidden(splitBtn, !canSplit);
      metricsValid = false;
      triggerHandwritingRedraw();
      if (global.Scratchpad && typeof Scratchpad.syncAnnotLayout === 'function') { try { Scratchpad.syncAnnotLayout(); } catch (e) {} }
      if (global.DoubtAnnotator && typeof DoubtAnnotator.scheduleRenderPins === 'function') { try { DoubtAnnotator.scheduleRenderPins(); } catch (e) {} }
    }

    function setSplitMode(nextOn) {
      splitEnabled = !!nextOn; saveSplitPref(splitEnabled); applySplitLayout(); scheduleUpdate();
    }

    // 绑定每道大题题头的「左右对照」按钮
    var toggleCleanups = [];
    for (var qi = 0; qi < questions.length; qi++) {
      var tBtns = questions[qi].querySelectorAll ? questions[qi].querySelectorAll('[data-split-toggle="1"]') : [];
      for (var tj = 0; tj < tBtns.length; tj++) {
        (function (btnEl) {
          var onClick = function () { setSplitMode(!splitEnabled); };
          btnEl.addEventListener('click', onClick);
          toggleCleanups.push(function () { if (btnEl.removeEventListener) btnEl.removeEventListener('click', onClick); });
        })(tBtns[tj]);
      }
    }

    function populateDock(qEl) {
      UI.clear(dockBody);
      var stemPane = qEl.querySelector('.question-stem-pane');
      if (!stemPane) return;
      var hEl = stemPane.querySelector('h3, .teaching-kicker, .card-head h2');
      var titleText = hEl && hEl.textContent ? String(hEl.textContent).trim() : '对照题干';
      titleEl.textContent = titleText.length > 32 ? titleText.slice(0, 32) + '…' : titleText;

      var targetFrag = (document && typeof document.createDocumentFragment === 'function') ? document.createDocumentFragment() : dockBody;
      var ctxEl = stemPane.querySelector('.question-context'), ctxClone = ctxEl ? cloneCleanNode(ctxEl) : null;
      if (ctxClone) { if (ctxClone.classList) ctxClone.classList.add('question-stem-dock-context'); targetFrag.appendChild(ctxClone); }
      var promptEl = stemPane.querySelector('.course-prompt'), promptClone = promptEl ? cloneCleanNode(promptEl) : null;
      if (promptClone) { if (promptClone.classList) promptClone.classList.add('question-stem-dock-prompt'); targetFrag.appendChild(promptClone); }
      // 若处于定向补答模式，一并呈现「本次只需补答」要点，避免忘记只需写哪几问
      var partialPending = stemPane.querySelector('.partial-retry-panel:not(.is-full-mode) .partial-retry-list.is-pending, .partial-retry-panel:not(.is-full-mode) .partial-retry-fallback-hint');
      var prClone = partialPending ? cloneCleanNode(partialPending) : null;
      if (prClone) targetFrag.appendChild(h('div.question-stem-dock-partial', [h('span.question-stem-dock-partial-tag', { text: '本次补答' }), prClone]));
      // 若原题有配图，提供轻巧缩略图/快捷查看按钮，直接复用原图灯箱或跳回题图
      var figs = stemPane.querySelectorAll ? Array.from(stemPane.querySelectorAll('.question-figure img, .lesson-svg-inline svg, .solid-geometry-figure, .physics-kinematics-figure')) : [];
      if (figs.length) {
        var figBtns = figs.map(function (figNode, fIdx) {
          var isImg = figNode.tagName === 'IMG' && figNode.src;
          return h('button.question-stem-dock-fig-btn', {
            type: 'button', title: isImg ? '点击放大查看本题配图' : '跳回查看本题配图',
            onclick: function () {
              if (isImg && typeof figNode.click === 'function') figNode.click();
              else if (typeof figNode.scrollIntoView === 'function') {
                try { figNode.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { figNode.scrollIntoView(); }
              }
            }
          }, [
            isImg ? h('img.question-stem-dock-fig-thumb', { src: figNode.src, alt: figNode.alt || ('题图 ' + (fIdx + 1)) }) : null,
            h('span', { text: figs.length > 1 ? ('查看题图 ' + (fIdx + 1)) : '查看本题配图' })
          ]);
        });
        targetFrag.appendChild(h('div.question-stem-dock-figs', figBtns));
      }
      if (targetFrag !== dockBody) dockBody.appendChild(targetFrag);
      // 兜底：仅当克隆题干未含 .katex 且实际包含公式分隔符时才补跑一次 KaTeX
      if (!dockBody.querySelector('.katex')) {
        var rawTxt = dockBody.textContent || '';
        if (rawTxt.indexOf('$') >= 0 || rawTxt.indexOf('\\') >= 0) math(dockBody);
      }
      if (dockBody.scrollTop) dockBody.scrollTop = 0;
    }

    function measureMetrics() {
      var sy = readWinScrollY(), inFocus = !!(document.body && document.body.classList && document.body.classList.contains('focus-mode-active'));
      cachedInFocus = inFocus;
      var tr = null, fbr = null;
      if (!inFocus) {
        if ((!cachedTopbar || cachedTopbar.isConnected === false) && document.querySelector) cachedTopbar = document.querySelector('.topbar');
        tr = cachedTopbar && cachedTopbar.getBoundingClientRect ? cachedTopbar.getBoundingClientRect() : null;
      } else {
        if ((!cachedFocusBar || cachedFocusBar.isConnected === false) && document.querySelector) cachedFocusBar = document.querySelector('.focus-floating-bar');
        if (cachedFocusBar && !cachedFocusBar.hidden && cachedFocusBar.getBoundingClientRect) fbr = cachedFocusBar.getBoundingClientRect();
      }
      cachedBaseTop = inFocus ? 12 : ((tr && tr.bottom > 0 ? Math.round(tr.bottom) : 0) + 8);
      cachedFocusBarBox = (fbr && fbr.height > 0) ? { left: fbr.left, bottom: fbr.bottom, height: fbr.height } : null;
      var nextMetrics = [];
      for (var i = 0; i < qItems.length; i++) {
        var item = qItems[i], qEl = item.qEl, stemPane = item.stemPane, workPane = item.workPane;
        if (!qEl || !qEl.isConnected || !stemPane || !workPane ||
            (qEl.classList && qEl.classList.contains('is-split-compare') && !qEl.classList.contains('is-split-compact')) ||
            !stemPane.getBoundingClientRect || !workPane.getBoundingClientRect || !qEl.getBoundingClientRect) {
          nextMetrics.push(null); continue;
        }
        var qr = qEl.getBoundingClientRect();
        if (qr.width <= 0) { nextMetrics.push(null); continue; }
        var sr = stemPane.getBoundingClientRect(), wr = workPane.getBoundingClientRect();
        nextMetrics.push({ qEl: qEl, stemPane: stemPane, left: qr.left, width: qr.width, qTop: qr.top + sy, qBottom: qr.bottom + sy, stemHeight: sr.height, stemBottom: sr.bottom + sy, workTop: wr.top + sy, workHeight: wr.height, workBottom: wr.bottom + sy });
      }
      cachedMetrics = nextMetrics; metricsValid = true;
    }

    function update(forceMeasure) {
      rafId = 0;
      if (!root.isConnected) { cleanup(); return; }
      var hasDockable = false;
      for (var ck = 0; ck < qItems.length; ck++) {
        var ci = qItems[ck];
        if (ci && ci.qEl.isConnected && ci.stemPane && ci.workPane &&
            !(ci.qEl.classList && ci.qEl.classList.contains('is-split-compare') && !ci.qEl.classList.contains('is-split-compact'))) {
          hasDockable = true; break;
        }
      }
      if (!hasDockable) { activeQ = null; hideDock(); return; }
      var inFocusNow = !!(document.body && document.body.classList && document.body.classList.contains('focus-mode-active'));
      if (forceMeasure || !metricsValid || cachedInFocus !== inFocusNow) measureMetrics();
      var sy = readWinScrollY(), vh = global.innerHeight || 800, baseTop = cachedBaseTop, fbr = cachedFocusBarBox, hit = null;
      for (var i = 0; i < cachedMetrics.length; i++) {
        var m = cachedMetrics[i];
        if (!m || !m.qEl.isConnected || m.width <= 0) continue;
        var isCur = (activeQ === m.qEl), stemLimit = baseTop + (isCur ? 30 : 14);
        var workBottomMin = baseTop + (isCur ? 88 : 110), workTopMax = vh - (isCur ? 24 : 40);
        if (m.qBottom - sy <= workBottomMin || m.qTop - sy >= workTopMax) continue;
        if (m.stemHeight > 0 && m.workHeight > 0 && (m.stemBottom - sy) < stemLimit && (m.workBottom - sy) > workBottomMin && (m.workTop - sy) < workTopMax) {
          hit = m; break;
        }
      }
      // 批量写阶段：滚离边界仅隐藏而不销毁已克隆题干，同题回滑零深拷贝/零强制回流
      if (!hit) { activeQ = null; hideDock(); return; }
      if (activeQ !== hit.qEl) {
        activeQ = hit.qEl;
        var nextSig = readStemContentSig(hit.stemPane);
        if (populatedQ !== hit.qEl || populatedSig !== nextSig) {
          if (populatedQ !== hit.qEl) dockCollapsed = false;
          populatedQ = hit.qEl; populatedSig = nextSig;
          populateDock(hit.qEl); syncCollapseUi();
        }
      }
      var leftVal = Math.max(10, Math.round(hit.left)), widthVal = Math.max(260, Math.min(Math.round(hit.width), (global.innerWidth || 1280) - leftVal - 10)), topVal = baseTop;
      if (fbr && fbr.height > 0 && fbr.bottom > topVal && (leftVal + widthVal) > (fbr.left - 8)) topVal = Math.round(fbr.bottom) + 8;
      var nextTop = topVal + 'px', nextLeft = leftVal + 'px', nextWidth = widthVal + 'px';
      if (nextTop !== lastDockTop) { dockEl.style.top = nextTop; lastDockTop = nextTop; }
      if (nextLeft !== lastDockLeft) { dockEl.style.left = nextLeft; lastDockLeft = nextLeft; }
      if (nextWidth !== lastDockWidth) { dockEl.style.width = nextWidth; lastDockWidth = nextWidth; }
      setHidden(splitBtn, !activeCanSplit);
      showDock();
    }

    function scheduleUpdate(forceMeasure) {
      if (!root.isConnected) { cleanup(); return; }
      if (forceMeasure) metricsValid = false;
      if (typeof global.requestAnimationFrame === 'function') {
        if (!rafId) rafId = global.requestAnimationFrame(function () { update(false); });
      } else update(!!forceMeasure);
    }
    function onScroll() { scheduleUpdate(false); }
    function onResize() { if (!root.isConnected) { cleanup(); return; } metricsValid = false; applySplitLayout(); scheduleUpdate(true); }
    function onAsyncLayout(ev) {
      if (!root.isConnected) { cleanup(); return; }
      if (ev && ev.type === 'load' && (!ev.target || String(ev.target.tagName || '').toUpperCase() !== 'IMG')) return;
      metricsValid = false; scheduleUpdate(true);
    }
    function syncNow() { metricsValid = false; update(true); }
    function clearLayoutTimers() { for (var t = 0; t < layoutTimers.length; t++) global.clearTimeout(layoutTimers[t]); layoutTimers = []; }

    function cleanup() {
      if (activeStemDockCleanup === cleanup) activeStemDockCleanup = null;
      if (activeStemDockUpdate === syncNow) activeStemDockUpdate = null;
      clearLayoutTimers();
      if (rafId && typeof global.cancelAnimationFrame === 'function') { try { global.cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
      if (bodyObserver) { try { bodyObserver.disconnect(); } catch (e) {} bodyObserver = null; }
      if (dockResizeObs) { try { dockResizeObs.disconnect(); } catch (e) {} dockResizeObs = null; }
      if (root && typeof root.removeEventListener === 'function') {
        root.removeEventListener('load', onAsyncLayout, true);
        root.removeEventListener('toggle', onAsyncLayout, true);
      }
      for (var c = 0; c < toggleCleanups.length; c++) { try { toggleCleanups[c](); } catch (e) {} }
      toggleCleanups = []; populatedQ = null; populatedSig = ''; cachedMetrics = [];
      if (dockEl && dockEl.parentNode) dockEl.parentNode.removeChild(dockEl);
      if (global.removeEventListener) { global.removeEventListener('scroll', onScroll); global.removeEventListener('resize', onResize); }
    }

    activeStemDockCleanup = cleanup; activeStemDockUpdate = syncNow;
    if (global.addEventListener) {
      global.addEventListener('scroll', onScroll, { passive: true });
      global.addEventListener('resize', onResize, { passive: true });
    }
    if (root && typeof root.addEventListener === 'function') {
      root.addEventListener('load', onAsyncLayout, true);
      root.addEventListener('toggle', onAsyncLayout, true);
    }
    if (typeof global.ResizeObserver === 'function') {
      try {
        dockResizeObs = new global.ResizeObserver(function () {
          if (!root.isConnected) { cleanup(); return; }
          metricsValid = false; scheduleUpdate(false);
        });
        dockResizeObs.observe(root);
        for (var ri = 0; ri < qItems.length; ri++) if (qItems[ri] && qItems[ri].qEl) dockResizeObs.observe(qItems[ri].qEl);
      } catch (e) {}
    }
    if (typeof global.MutationObserver === 'function' && document.body) {
      /* 仅监听改变页面宽度的布局类，隔绝 tablet-pen-touching / tablet-pen-scrolling 触发回流与手写板重绘雪崩 */
      var dockLayoutClasses = ['study-assist-open', 'study-assist-shift', 'scratchpad-open', 'scratchpad-shift', 'scratchpad-dock-right', 'scratchpad-dock-bottom', 'focus-mode-active', 'sidebar-collapsed', 'sidebar-open', 'is-focus-reading'];
      var readDockSig = function () {
        var cl = document.body && document.body.classList, s = '';
        if (!cl) return s;
        for (var li = 0; li < dockLayoutClasses.length; li++) if (cl.contains(dockLayoutClasses[li])) s += li + ',';
        return s;
      };
      var lastDockSig = readDockSig();
      bodyObserver = new global.MutationObserver(function () {
        if (!root.isConnected) { cleanup(); return; }
        var nextSig = readDockSig();
        if (nextSig === lastDockSig) return;
        lastDockSig = nextSig; metricsValid = false;
        applySplitLayout(); scheduleUpdate(true); clearLayoutTimers();
        if (global.setTimeout) layoutTimers.push(global.setTimeout(function () { if (root.isConnected) { metricsValid = false; applySplitLayout(); scheduleUpdate(true); } }, 290));
      });
      bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    applySplitLayout();
    update(true);
  }

  function unansweredJumpBtn(unansweredList, questions) {
    if (!Array.isArray(unansweredList) || !unansweredList.length) return null;
    var first = unansweredList[0];
    var firstId = (first && typeof first === 'object') ? String(first.id || '') : String(first || '');
    if (!firstId) return null;
    var idx = 0;
    if (Array.isArray(questions)) {
      for (var i = 0; i < questions.length; i++) {
        if (questions[i] && String(questions[i].id || '') === firstId) { idx = i + 1; break; }
      }
    }
    var label = idx > 0 ? ('跳到第 ' + idx + ' 题') : '定位未做必做题';
    return h('button.btn.focus-jump-unanswered-btn', {
      type: 'button',
      text: label,
      onclick: function () {
        var scope = (document.getElementById && document.getElementById('view')) || document;
        if (!scope || typeof scope.querySelector !== 'function') return;
        var target = scope.querySelector('[data-question-id="' + firstId.replace(/"/g, '\\"') + '"]');
        if (!target) return;
        // 错题分屏显示，先切换到目标题，再定位输入框。
        if (target.closest && target.closest('.review-retry-panel[hidden]')) {
          var tabs = scope.querySelectorAll('.review-retry-capsule');
          for (var j = 0; j < tabs.length; j++) {
            if (tabs[j].getAttribute('data-retry-qid') === firstId) { tabs[j].click(); break; }
          }
        }
        if (typeof target.scrollIntoView === 'function') {
          try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { target.scrollIntoView(); }
        }
        var field = target.querySelector ? target.querySelector('textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), button:not([disabled])') : null;
        var focusNode = field || target;
        if (focusNode && typeof focusNode.focus === 'function') {
          try { focusNode.focus({ preventScroll: true }); } catch (e2) {}
        }
        if (target.classList) {
          target.classList.remove('is-jump-flash');
          if (typeof target.offsetWidth === 'number') void target.offsetWidth;
          target.classList.add('is-jump-flash');
          if (typeof global.setTimeout === 'function') {
            global.setTimeout(function () {
              if (target && target.isConnected !== false && target.classList) target.classList.remove('is-jump-flash');
            }, 1600);
          }
        }
      }
    });
  }

  Pages.kb.title = '知识库'; Pages.kb.sub = function () { return Subjects.registry[Subjects.active()].name + ' · 模块 / 专题 / 知识点'; }; Pages.kb.render = function () { return catalog('kb'); };
  Pages.courses.title = '课程内容'; Pages.courses.sub = function () { return Subjects.registry[Subjects.active()].name + ' · 清晰目标，逐课学习'; }; Pages.courses.render = function () { return catalog(Subjects.active() === 'english' ? Store.get().ui.libraryKind || 'lessons' : 'lessons'); };
  global.LearningUI = { btn: btn, p: p, detail: detail, math: math, formatMathText: formatMathText, formatPreviewMath: formatPreviewMath, createMathPreview: createMathPreview, createSubmittedAnswerDisplay: createSubmittedAnswerDisplay, attachSubmittedAnswerView: attachSubmittedAnswerView, bindAutoGrowTextarea: bindAutoGrowTextarea, createSplitToggleBtn: createSplitToggleBtn, attachQuestionStemDock: attachQuestionStemDock, syncQuestionStemDock: syncQuestionStemDock, cleanupQuestionDock: cleanupQuestionDock, extractKatexSelectionText: extractKatexSelectionText, renderSolutionNodes: renderSolutionNodes, renderExplainParagraphs: renderExplainParagraphs, feedbackFlow: feedbackFlow, notify: notify, openPhysics: openPhysics, openCard: openCard, openCourse: openCourse, cardLink: cardLink, connections: connections,
    safeChapters: safeChapters, unifiedV3: unifiedV3, deepBadge: deepBadge, v4Mark: v4Mark, v2Badge: v2Badge, partialRetryPanel: partialRetryPanel, aiGradingCard: aiGradingCard, buildRegradeDrawer: buildRegradeDrawer, aiGradingError: aiGradingError, masterySummaryBox: masterySummaryBox, completionActions: completionActions, renderLessonCompletion: renderLessonCompletion, unansweredJumpBtn: unansweredJumpBtn };
  if (global.PageLifecycle && typeof PageLifecycle.registerPageCleanup === 'function') {
    PageLifecycle.registerPageCleanup('learning-question-dock', null, cleanupQuestionDock);
  }
})(window);
