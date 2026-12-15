/* Restricted numeric AST for local 2D plots. Never compiles or executes strings. */
(function (global) {
  'use strict';
  var LIMIT = { chars: 512, tokens: 180, depth: 24, samples: 1600, points: 500, parameters: 4, regionPieces: 96 };
  var FUN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    ln: Math.log, lg: Math.log10, exp: Math.exp, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs };
  function fail(message, editable) { var error = new Error(message); error.editable = !!editable; throw error; }
  function normalize(source) {
    var s = String(source || '').trim();
    if (s.length > LIMIT.chars) fail('公式过长，请缩短到 512 字以内。');
    s = s.replace(/^\$\$?|\$\$?$/g, '').replace(/^\\[([]|\\[)\]]$/g, '').replace(/\\(?:left|right)/g, '')
      .replace(/[−–﹣－]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt ')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ]+/g, function (v) { var from = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾ⁿ', to = '0123456789+-()n'; return '^(' + Array.from(v).map(function (c) { return to[from.indexOf(c)]; }).join('') + ')'; }).replace(/ₙ/g, '_n').replace(/\\(?:cdot|times)/g, '*')
      .replace(/\\(?:leqslant|leq|le)(?![A-Za-z])/g, '<=').replace(/\\(?:geqslant|geq|ge)(?![A-Za-z])/g, '>=').replace(/\\lt(?![A-Za-z])/g, '<').replace(/\\gt(?![A-Za-z])/g, '>').replace(/\\(?:neq|ne)(?![A-Za-z])/g, '≠').replace(/\\(?:land|wedge)(?![A-Za-z])/g, '∧').replace(/\\(?:lor|vee)(?![A-Za-z])/g, '∨').replace(/[≤≦]/g, '<=').replace(/[≥≧]/g, '>=')
      .replace(/\\pi/g, 'pi').replace(/\\(?:quad|qquad|[,;! ])/g, ' ').replace(/[\u200b\u2061-\u2064]/g, '').replace(/\\(?:dfrac|tfrac)/g, '\\frac');
    // Bounded structural translation of TeX groups, not a TeX interpreter.
    function group(pos) {
      while (s[pos] === ' ') pos++;
      if (s[pos] !== '{') { if (/[0-9A-Za-z]/.test(s[pos] || '')) return { text: s[pos], end: pos + 1 }; fail('这个 TeX 写法暂不支持，请改成括号公式。'); }
      var start = ++pos, level = 1;
      while (pos < s.length && level) { if (s[pos] === '{') level++; if (s[pos] === '}') level--; pos++; }
      if (level) fail('括号没有配对。');
      return { text: s.slice(start, pos - 1), end: pos };
    }
    for (var n = 0; /\\(?:frac|sqrt)/.test(s) && n < 24; n++) {
      var match = /\\(frac|sqrt)/.exec(s), a = group(match.index + match[0].length), end = a.end, replacement;
      if (match[1] === 'frac') { var b = group(end); end = b.end; replacement = '((' + a.text + ')/(' + b.text + '))'; }
      else replacement = 'sqrt(' + a.text + ')';
      s = s.slice(0, match.index) + replacement + s.slice(end);
    }
    s = s.replace(/\\(asin|acos|atan|sin|cos|tan|ln|lg|exp|log|abs)(?![A-Za-z])/g, '$1 ').replace(/a_\{n\}/g, 'a_n').replace(/\\(?:lvert|rvert|vert)/g, '|').replace(/\|([^|]+)\|/g, 'abs($1)').replace(/[{}]/g, function (x) { return x === '{' ? '(' : ')'; });
    return s.trim();
  }
  function parse(source) {
    var normalized = normalize(source);
    if (/[<>≠]/.test(normalized)) return inequalityModel(normalized);
    var m = /^(y|[fghFGH]|[A-Za-z]\s*\(\s*x\s*\)|a_n)\s*=\s*(.+)$/.exec(normalized);
    if (m && m[1] === 'y' && /(?:^|[^A-Za-z])y(?:[^A-Za-z]|$)|[xabckm]y|y[xabckm]/.test(m[2])) m = null;
    var equation = !m && normalized.indexOf('=') >= 0, bare = !m && !equation;
    if (m && /^x\s*\(/.test(m[1])) fail('x(x) 不是这里支持的函数名称。');
    var kind = m && m[1] === 'a_n' ? 'sequence' : 'function', variable = kind === 'sequence' ? 'n' : 'x', expression = m ? m[2] : normalized;
    if (equation) {
      var sides = normalized.split('=');
      if (sides.length !== 2 || !sides.every(function (s) { return s.trim(); })) fail('请选择一条完整等式，不含连等、条件或证明文字。');
      expression = '(' + sides[0] + ')-(' + sides[1] + ')';
    }
    var tokens = [], re = /\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?|([A-Za-z_]+)|([+\-*/^(),]))/gy, pos = 0, match;
    while (pos < expression.length) {
      if (!expression.slice(pos).trim()) break;
      re.lastIndex = pos; match = re.exec(expression);
      if (!match) fail('含有暂不支持的符号或条件，请先问 AI 澄清。');
      var compact = match[3] && /^(asin|acos|atan|sqrt|cbrt|sin|cos|tan|exp|abs|ln|lg)(x|n)$/.exec(match[3]);
      if (compact && compact[2] === variable) tokens.push({ t: 'id', v: compact[1] }, { t: 'id', v: compact[2] });
      else if (match[3] && /^[xabckmy]{2}$/.test(match[3]) && /[xy]/.test(match[3])) match[3].split('').forEach(function (id) { tokens.push({ t: 'id', v: id }); });
      else tokens.push(match[1] != null ? { t: 'num', v: Number(match[1] + (match[2] ? 'e' + match[2] : '')) } : { t: match[3] ? 'id' : match[4], v: match[3] });
      pos = re.lastIndex; if (tokens.length > LIMIT.tokens) fail('公式太复杂，请分开绘制。');
    }
    var i = 0, params = [], guards = [], domains = [], shorthand = false;
    function peek(t) { return tokens[i] && tokens[i].t === t; }
    function take(t) { if (!peek(t)) fail('公式不完整或括号不匹配。'); return tokens[i++]; }
    function node(op, a, b) { return { op: op, a: a, b: b }; }
    function primary(depth) {
      if (depth > LIMIT.depth) fail('括号嵌套过深。');
      if (peek('num')) { var number = take('num').v; if (!Number.isFinite(number) || number > 1e12) fail('数字超出绘图范围。'); return { op: 'num', v: number }; }
      if (peek('(')) { i++; var x = add(depth + 1); take(')'); return x; }
      if (peek('id')) {
        var id = take('id').v;
        if (Object.prototype.hasOwnProperty.call(FUN, id) || id === 'log') {
          var arg, base;
          if (peek('(')) {
            i++; arg = add(depth + 1);
            if (id === 'log') { if (!peek(',')) fail('log 请明确底数：log(2,x)，自然对数用 ln(x)。', true); take(','); base = arg; arg = add(depth + 1); }
            take(')');
          } else {
            if (id === 'log') fail('log 请明确底数和括号：log(2,x)，自然对数用 ln(x)。', peek('id') && tokens[i].v === variable);
            if (!(peek('id') || peek('num') || peek('+') || peek('-'))) fail('函数参数不完整，请加括号，如 ln(x)。');
            shorthand = true; arg = unary(depth + 1);
            if (peek('id') || peek('num') || peek('(')) fail('省略括号的函数参数有歧义，请写成 ln(2*x) 等完整形式。', true);
          }
          var call = { op: 'call', name: id, a: arg, b: base };
          if (id === 'tan') guards.push({ op: 'call', name: 'cos', a: arg });
          if (id === 'sqrt') domains.push({ ast: arg, strict: false });
          if (id === 'asin' || id === 'acos') { domains.push({ ast: node('+', { op: 'num', v: 1 }, arg), strict: false }); domains.push({ ast: node('-', { op: 'num', v: 1 }, arg), strict: false }); }
          if (id === 'ln' || id === 'lg' || id === 'log') domains.push({ ast: arg, strict: true });
          if (id === 'log') { domains.push({ ast: base, strict: true }); guards.push(node('-', base, { op: 'num', v: 1 })); }
          return call;
        }
        if (id === 'pi' || id === 'e') return { op: 'num', v: id === 'pi' ? Math.PI : Math.E };
        if (id === variable) return { op: 'variable' };
        if (equation && id === 'y') return { op: 'ordinate' };
        if (/^[abckm]$/.test(id)) { if (params.indexOf(id) < 0) params.push(id); if (params.length > LIMIT.parameters) fail('最多支持 4 个参数。'); return { op: 'parameter', name: id }; }
        fail(id === 'log' ? 'log 请明确底数：log(2,x)，自然对数用 ln(x)。' : '不支持的符号：' + id + '。可用参数 a、b、c、k、m。');
      }
      fail('公式不完整。');
    }
    function power(depth) {
      var a = primary(depth);
      if (peek('^')) {
        i++; var b = unary(depth + 1), v = constant(b), r = rational(b);
        if (!Number.isInteger(v) && !(r && r[1] % 2)) domains.push({ ast: a, strict: false });
        if (r ? r[0] <= 0 : !Number.isFinite(v) || v <= 0) guards.push(a);
        return node('^', a, b);
      }
      return a;
    }
    function unary(depth) { if (depth > LIMIT.depth) fail('公式嵌套过深。'); if (peek('+')) { i++; return unary(depth + 1); } if (peek('-')) { i++; return node('neg', unary(depth + 1)); } return power(depth); }
    function mul(depth) { var a = unary(depth); while (peek('*') || peek('/') || peek('(') || peek('id') || peek('num')) { var op = peek('*') || peek('/') ? tokens[i++].t : '*', b = unary(depth); if (op === '/') guards.push(b); a = node(op, a, b); } return a; }
    function add(depth) { var a = mul(depth); while (peek('+') || peek('-')) { var op = tokens[i++].t; a = node(op, a, mul(depth)); } return a; }
    var ast = add(0); if (i !== tokens.length) fail('只能绘制一条明确公式；请去掉额外条件。');
    if (bare && (/^[A-Za-z]+$/.test(normalized) && !/^(asin|acos|atan|sqrt|cbrt|sin|cos|tan|exp|abs|ln|lg)x$/.test(normalized) || !contains(ast, 'variable') || ast.op === 'variable')) fail('请选择含 x 的完整表达式，例如 x^2+1；单个字母不自动绘图。');
    var model = { kind: kind, variable: variable, formula: normalized, ast: ast, parameters: params.sort(), guards: guards, domains: domains };
    if (equation) return equationModel(model);
    // Show the accepted argument grouping explicitly; do not change arithmetic order.
    if (shorthand) {
      function precedence(n) { return n.op === '+' || n.op === '-' ? 1 : n.op === '*' || n.op === '/' ? 2 : n.op === 'neg' ? 3 : n.op === '^' ? 4 : 5; }
      function display(n) {
        if (n.op === 'num') return String(n.v);
        if (n.op === 'variable') return variable;
        if (n.op === 'parameter') return n.name;
        if (n.op === 'call') return n.name + '(' + (n.name === 'log' ? display(n.b) + ',' : '') + display(n.a) + ')';
        var left = display(n.a), level = precedence(n);
        if (precedence(n.a) < level || n.op === '^' && n.a.op === '^') left = '(' + left + ')';
        if (n.op === 'neg') return '-' + left;
        var right = display(n.b);
        if (precedence(n.b) < level || precedence(n.b) === level && n.op !== '^') right = '(' + right + ')';
        return left + n.op + right;
      }
      var label = m ? m[1].replace(/\s/g, '') : 'y';
      if (/^[fghFGH]$/.test(label)) label += '(x)';
      var explicit = label + '=' + display(ast);
      if (explicit.length <= LIMIT.chars) normalized = explicit;
    } else if (m && /^[fghFGH]$/.test(m[1])) normalized = m[1] + '(x)=' + expression;
    model.formula = bare && !shorthand ? 'y=' + normalized : normalized;
    if (bare) model.note = '按 y=' + expression + ' 绘制选中的表达式。';
    return model;
  }
  // Deliberately finite scope: explicit y-versus-f(x), or one/two x bounds.
  // Every expression still passes through the same restricted parser, never JXG strings.
  function inequalityModel(source) {
    var message = '这类不等式暂不支持区域绘图。可输入 y>f(x)、y≤f(x)、x>a 或 -1<x≤2；双函数夹层、圆内部、一般隐式式、多变量和逻辑组合不会自动求解；请核对条件后编辑。';
    var words = source.match(/[A-Za-z_]+/g) || [];
    var mathematical = /^[0-9A-Za-z_\s.+\-*/^(),<>=≠&|∧∨且或]+$/.test(source) && /[xy]/.test(source) && words.every(function (word) {
      return /^[A-Za-z]$/.test(word) || /^(?:pi|abs|asin|acos|atan|sqrt|cbrt|sin|cos|tan|exp|ln|lg|log)$/.test(word) || /^(?:asin|acos|atan|sqrt|cbrt|sin|cos|tan|exp|abs|ln|lg)x$/.test(word) || /^[xabckmy]{2}$/.test(word);
    });
    function unsupported(detail) { fail(detail || message, mathematical); }
    if (!mathematical) unsupported('请选择一条明确的不等式，不含说明文字或未知命令。');
    var parts = source.split(/(<=|>=|<|>)/).map(function (s) { return s.trim(); });
    if ((parts.length !== 3 && parts.length !== 5) || parts.some(function (s) { return !s; }) || /[=&|∧∨且或]/.test(parts.filter(function (_, i) { return i % 2 === 0; }).join(''))) unsupported();
    function reverse(op) { return op.replace(/[<>]/, function (c) { return c === '<' ? '>' : '<'; }); }
    function expression(text, fixed) {
      var m;
      try { m = parse('y=' + text); } catch (e) { unsupported('边界表达式无法安全读取：' + e.message); }
      if (m.branches || m.originalAst || m.kind !== 'function' || fixed && contains(m.ast, 'variable')) unsupported(fixed ? 'x 的区间端点必须是不含 x、y 的常数或参数表达式。' : message);
      return m;
    }
    var model = { kind: 'inequality', formula: source, variable: 'x', parameters: [], guards: [], domains: [], bounds: [] };
    function merge(m) { m.parameters.forEach(function (p) { if (model.parameters.indexOf(p) < 0) model.parameters.push(p); }); if (model.parameters.length > LIMIT.parameters) unsupported('最多支持 4 个参数。'); }
    function bound(text, op) { var m = expression(text, true); merge(m); return { model: m, side: op[0] === '>' ? 'lower' : 'upper', inclusive: op.length === 2 }; }
    if (parts.length === 5) {
      if (parts[2] !== 'x') unsupported();
      model.axis = 'x'; model.bounds = [bound(parts[0], reverse(parts[1])), bound(parts[4], parts[3])];
      if (model.bounds[0].side === model.bounds[1].side) unsupported('链式区间需有一个下界和一个上界，例如 -1<x≤2。');
    } else {
      var axis = parts[0] === 'y' || parts[2] === 'y' ? 'y' : parts[0] === 'x' || parts[2] === 'x' ? 'x' : '';
      if (!axis) unsupported();
      var direct = parts[0] === axis, other = direct ? parts[2] : parts[0], op = direct ? parts[1] : reverse(parts[1]);
      model.axis = axis;
      if (axis === 'x') model.bounds = [bound(other, op)];
      else {
        model.boundary = expression(other, false); merge(model.boundary);
        model.side = op[0] === '>' ? 'above' : 'below'; model.inclusive = op.length === 2;
        model.guards = model.boundary.guards; model.domains = model.boundary.domains;
      }
    }
    model.parameters.sort();
    model.note = '阴影表示当前视窗内的' + (model.axis === 'x' ? '垂直半平面或区间条带' : '曲线' + (model.side === 'above' ? '上方' : '下方') + '区域') + '；虚线/空心端点不含边界，实线/实心端点含边界。';
    return model;
  }
  function contains(n, op) { return !!n && (n.op === op || contains(n.a, op) || contains(n.b, op)); }
  function equationModel(model) {
    var message = '这条方程暂不能安全转换。支持 y 的一次/二次方程，最高次系数须为非零数字常量；xy=0、sin(y)=x、x=1 等暂不直接绘图，请核对后输入明确的 y=… 分支。';
    function unsupported() { fail(message, true); }
    function num(v) { return { op: 'num', v: v }; }
    function calc(op, a, b) {
      if (a.op === 'num' && b.op === 'num') {
        var v = value({ op: op, a: a, b: b }, 0, {}, undefined, true);
        if (Number.isFinite(v)) return num(v);
        fail('方程转换的中间数值超出本地计算范围，请先缩放数字系数。', true);
      }
      if (op === '+' && a.op === 'num' && a.v === 0) return b;
      if ((op === '+' || op === '-') && b.op === 'num' && b.v === 0) return a;
      if (op === '*' && (a.op === 'num' && a.v === 0 || b.op === 'num' && b.v === 0)) return num(0);
      if ((op === '*' || op === '/') && b.op === 'num' && b.v === 1) return a;
      return { op: op, a: a, b: b };
    }
    var budget = 0;
    function poly(n) {
      if (++budget > LIMIT.tokens * 4) unsupported();
      if (!contains(n, 'ordinate')) return [n];
      if (n.op === 'ordinate') return [num(0), num(1)];
      if (n.op === 'neg') return poly(n.a).map(function (v) { return calc('-', num(0), v); });
      if (n.op === '^' && n.b.op === 'num' && (n.b.v === 1 || n.b.v === 2)) {
        if (n.b.v === 1) return poly(n.a);
        return poly({ op: '*', a: n.a, b: n.a });
      }
      if (['+', '-', '*', '/'].indexOf(n.op) < 0 || n.op === '/' && contains(n.b, 'ordinate')) unsupported();
      var a = poly(n.a), b = poly(n.b), out = [], i, j;
      if (n.op === '*') {
        if (a.length + b.length > 4) unsupported();
        for (i = 0; i < a.length + b.length - 1; i++) out[i] = num(0);
        a.forEach(function (v, i) { b.forEach(function (w, j) { out[i+j] = calc('+', out[i+j], calc('*', v, w)); }); });
      } else if (n.op === '/') out = a.map(function (v) { return calc('/', v, b[0]); });
      else for (i = 0; i < Math.max(a.length, b.length); i++) out.push(calc(n.op, a[i] || num(0), b[i] || num(0)));
      while (out.length > 1 && out[out.length - 1].op === 'num' && out[out.length - 1].v === 0) out.pop();
      return out;
    }
    if (model.guards.some(function (n) { return contains(n, 'ordinate'); }) || model.domains.some(function (d) { return contains(d.ast, 'ordinate'); })) unsupported();
    var coefficients = poly(model.ast), leading = coefficients[coefficients.length - 1];
    if (coefficients.length < 2 || leading.op !== 'num' || !Number.isFinite(leading.v) || Math.abs(leading.v) < 1e-12) unsupported();
    // Recheck the unsimplified equation at every sampled point, including domains
    // of factors that become zero. Only intermediate equation arithmetic may exceed
    // 1e12; input literals and final graph coordinates retain their existing limits.
    model.originalAst = model.ast;
    // Never cancel a variable/parameter coefficient: that can lose vertical components (xy=0).
    if (coefficients.length === 2) {
      model.ast = calc('/', calc('-', num(0), coefficients[0]), leading);
      model.note = '已等价整理为 y 关于 x 的显式函数；保留原式限制。';
    } else {
      var a = coefficients[2], b = coefficients[1], c = coefficients[0];
      var disc = calc('-', calc('*', b, b), calc('*', calc('*', num(4), a), c));
      var root = { op: 'call', name: 'sqrt', a: disc }, denominator = calc('*', num(2), a), minusB = calc('-', num(0), b);
      model.branches = [calc('/', calc('+', minusB, root), denominator), calc('/', calc('-', minusB, root), denominator)];
      model.ast = model.branches[0]; model.domains.push({ ast: disc, strict: false });
      model.note = '按关于 y 的二次方程绘制两条实数分支，判别式小于 0 处留空；不支持一般隐式曲线。';
    }
    return model;
  }
  function constant(n) { if (n.op === 'num') return n.v; if (n.op === 'neg') return -constant(n.a); return NaN; }
  function rational(n) {
    if (n.op === 'neg') { var r = rational(n.a); return r && [-r[0], r[1]]; }
    if (n.op !== '/') return null;
    var a = constant(n.a), b = constant(n.b);
    if (!Number.isInteger(a) || !Number.isInteger(b) || !b || Math.abs(a) > 10000 || Math.abs(b) > 10000) return null;
    function gcd(x, y) { return y ? gcd(y, x % y) : x; }
    var g = gcd(Math.abs(a), Math.abs(b)); return [a / g * Math.sign(b), Math.abs(b) / g];
  }
  function value(n, x, params, ordinate, intermediate) {
    var a, b, result;
    switch (n.op) {
      case 'num': return n.v; case 'variable': return x; case 'ordinate': return ordinate;
      case 'parameter': return Object.prototype.hasOwnProperty.call(params, n.name) ? Number(params[n.name]) : 1;
      case 'neg': result = -value(n.a, x, params, ordinate, intermediate); break;
      case 'call':
        a = value(n.a, x, params, ordinate, intermediate);
        if (n.name === 'log') { b = value(n.b, x, params, ordinate, intermediate); result = a > 0 && b > 0 && b !== 1 ? Math.log(a) / Math.log(b) : NaN; }
        else if (n.name === 'tan' && Math.abs(Math.cos(a)) < 1e-10) result = NaN;
        else result = FUN[n.name](a);
        break;
      default:
        a = value(n.a, x, params, ordinate, intermediate); b = value(n.b, x, params, ordinate, intermediate);
        if (n.op === '+') result = a + b;
        if (n.op === '-') result = a - b;
        if (n.op === '*') result = a * b;
        if (n.op === '/') result = b === 0 ? NaN : a / b;
        if (n.op === '^') {
          var r = a < 0 ? rational(n.b) : null;
          result = a === 0 && b <= 0 ? NaN : r && r[1] % 2 ? (r[0] % 2 ? -1 : 1) * Math.pow(-a, b) : Math.pow(a, b);
        }
    }
    return Number.isFinite(result) && (intermediate || Math.abs(result) <= 1e12) ? result : NaN;
  }
  // Conservative interval bounds prevent connecting across an unseen narrow pole.
  // If a denominator cannot be bounded safely, omit the interval rather than guess.
  function interval(n, lo, hi, params) {
    var wide = [-Infinity, Infinity], a, b, v;
    if (n.op === 'num') return [n.v, n.v];
    if (n.op === 'variable') return [lo, hi];
    if (n.op === 'parameter') { v = value(n, lo, params); return [v, v]; }
    a = interval(n.a, lo, hi, params);
    if (n.op === 'neg') return [-a[1], -a[0]];
    if (n.op === 'call') {
      if (!a.every(Number.isFinite) || Math.max(Math.abs(a[0]), Math.abs(a[1])) > 1e12) return wide;
      if (n.name === 'sin' || n.name === 'cos') {
        var fn = FUN[n.name], offset = n.name === 'sin' ? Math.PI / 2 : 0;
        var low = Math.min(fn(a[0]), fn(a[1])), high = Math.max(fn(a[0]), fn(a[1]));
        if (a[1] - a[0] >= Math.PI * 2) return [-1, 1];
        for (var k = Math.ceil((a[0] - offset) / Math.PI); k <= Math.floor((a[1] - offset) / Math.PI); k++) { if (k % 2) low = -1; else high = 1; }
        return [low, high];
      }
      if (n.name === 'abs') return [a[0] <= 0 && a[1] >= 0 ? 0 : Math.min(Math.abs(a[0]), Math.abs(a[1])), Math.max(Math.abs(a[0]), Math.abs(a[1]))];
      if (['exp', 'sqrt', 'cbrt', 'ln', 'lg', 'asin', 'atan'].indexOf(n.name) >= 0) { var one = FUN[n.name](a[0]), two = FUN[n.name](a[1]); return Number.isNaN(one) || Number.isNaN(two) ? wide : [one, two]; }
      return wide;
    }
    b = interval(n.b, lo, hi, params);
    if (n.op === '+') return [a[0] + b[0], a[1] + b[1]];
    if (n.op === '-') return [a[0] - b[1], a[1] - b[0]];
    if (n.op === '*') { v = [a[0]*b[0], a[0]*b[1], a[1]*b[0], a[1]*b[1]]; return v.some(Number.isNaN) ? wide : [Math.min.apply(null,v),Math.max.apply(null,v)]; }
    if (n.op === '/') { if (b[0] <= 0 && b[1] >= 0) return wide; v = [a[0]/b[0],a[0]/b[1],a[1]/b[0],a[1]/b[1]]; return [Math.min.apply(null,v),Math.max.apply(null,v)]; }
    if (n.op === '^' && b[0] === b[1] && Number.isInteger(b[0]) && Math.abs(b[0]) <= 32) {
      if (b[0] < 0 && a[0] <= 0 && a[1] >= 0) return wide;
      v = [Math.pow(a[0],b[0]),Math.pow(a[1],b[0])];
      return [b[0] > 0 && b[0] % 2 === 0 && a[0] <= 0 && a[1] >= 0 ? 0 : Math.min.apply(null,v),Math.max.apply(null,v)];
    }
    return wide;
  }
  // Locate removable exclusions using bounded exact polynomial arithmetic.
  // Decimal coefficients are fractions: a near cancellation must not become a hole.
  // This is optional annotation, never a replacement for the original AST/domain.
  function removableHoles(model, min, max, params) {
    if (!model.guards.length || typeof BigInt !== 'function') return [];
    try {
      var degreeLimit = 12, coefficientBits = 512, zero = { n: BigInt(0), d: BigInt(1) }, one = { n: BigInt(1), d: BigInt(1) };
      function abs(n) { return n < 0 ? -n : n; }
      function gcd(a, b) { a = abs(a); b = abs(b); while (b) { var rest = a % b; a = b; b = rest; } return a; }
      function q(n, d) {
        if (!d) throw Error('Undefined fraction');
        if (!n) return zero;
        if (d < 0) { n = -n; d = -d; }
        var common = gcd(n, d); n /= common; d /= common;
        if (abs(n).toString(2).length > coefficientBits || d.toString(2).length > coefficientBits) throw Error('Annotation budget');
        return { n: n, d: d };
      }
      function number(v) {
        if (!Number.isFinite(v)) throw Error('Nonfinite coefficient');
        var parts = String(v).toLowerCase().split('e'), mantissa = parts[0], exp = Number(parts[1] || 0);
        var decimals = (mantissa.split('.')[1] || '').length, digits = mantissa.replace('.', ''), power = exp - decimals;
        return power >= 0 ? q(BigInt(digits) * BigInt(10) ** BigInt(power), one.d) : q(BigInt(digits), BigInt(10) ** BigInt(-power));
      }
      function add(a, b) { return q(a.n * b.d + b.n * a.d, a.d * b.d); }
      function neg(a) { return q(-a.n, a.d); }
      function mul(a, b) { return q(a.n * b.n, a.d * b.d); }
      function div(a, b) { return q(a.n * b.d, a.d * b.n); }
      function numeric(a) { return Number(a.n) / Number(a.d); }
      function trim(p) { while (p.length > 1 && !p[p.length - 1].n) p.pop(); if (p.length > degreeLimit + 1) throw Error('Annotation degree'); return p; }
      function isZero(p) { return p.length === 1 && !p[0].n; }
      function sum(a, b, sign) {
        return trim(Array.from({ length: Math.max(a.length, b.length) }, function (_, i) { return add(a[i] || zero, sign < 0 ? neg(b[i] || zero) : b[i] || zero); }));
      }
      function product(a, b) {
        if (a.length + b.length - 2 > degreeLimit) throw Error('Annotation degree');
        var p = Array(a.length + b.length - 1).fill(zero);
        a.forEach(function (x, i) { b.forEach(function (y, j) { p[i + j] = add(p[i + j], mul(x, y)); }); });
        return trim(p);
      }
      function quotient(a, b) {
        if (isZero(b)) throw Error('Zero polynomial');
        a = a.slice(); var out = Array(Math.max(1, a.length - b.length + 1)).fill(zero), steps = 0;
        while (!isZero(a) && a.length >= b.length) {
          if (++steps > degreeLimit + 1) throw Error('Annotation budget');
          var shift = a.length - b.length, coefficient = div(a[a.length - 1], b[b.length - 1]);
          out[shift] = add(out[shift], coefficient);
          b.forEach(function (x, i) { a[i + shift] = add(a[i + shift], neg(mul(coefficient, x))); }); trim(a);
        }
        return [trim(out), a];
      }
      function monic(p) { return isZero(p) ? p : p.map(function (x) { return div(x, p[p.length - 1]); }); }
      function common(a, b) { var steps = 0; while (!isZero(b)) { if (++steps > degreeLimit + 2) throw Error('Annotation budget'); var rest = quotient(a, b)[1]; a = b; b = rest; } return monic(a); }
      function reduced(n, d) {
        if (isZero(d)) throw Error('Undefined expression');
        var factor = common(n, d);
        return { n: quotient(n, factor)[0], d: quotient(d, factor)[0] };
      }
      function power(p, n) { var out = [one]; for (var i = 0; i < n; i++) out = product(out, p); return out; }
      var cache = new WeakMap();
      function fraction(n) {
        if (cache.has(n)) return cache.get(n);
        var a, b, out;
        if (n.op === 'num') out = { n: [number(n.v)], d: [one] };
        else if (n.op === 'variable') out = { n: [zero, one], d: [one] };
        else if (n.op === 'parameter') out = { n: [number(value(n, 0, params))], d: [one] };
        else {
          a = fraction(n.a);
          if (n.op === 'neg') out = { n: a.n.map(neg), d: a.d };
          else if (n.op === '^') {
            var exponent = constant(n.b);
            if (!Number.isInteger(exponent) || Math.abs(exponent) > 8) throw Error('Unsupported annotation exponent');
            out = exponent < 0 ? reduced(power(a.d, -exponent), power(a.n, -exponent)) : reduced(power(a.n, exponent), power(a.d, exponent));
          } else {
            if (['+', '-', '*', '/'].indexOf(n.op) < 0) throw Error('Non-rational annotation');
            b = fraction(n.b);
            if (n.op === '+' || n.op === '-') out = reduced(sum(product(a.n, b.d), product(b.n, a.d), n.op === '-' ? -1 : 1), product(a.d, b.d));
            if (n.op === '*') out = reduced(product(a.n, b.n), product(a.d, b.d));
            if (n.op === '/') out = reduced(product(a.n, b.d), product(a.d, b.n));
          }
        }
        cache.set(n, out); return out;
      }
      function evaluate(p, x) { var out = 0; for (var i = p.length - 1; i >= 0; i--) out = out * x + numeric(p[i]); return out; }
      function roots(p) {
        if (p.length === 2) return [-numeric(div(p[0], p[1]))];
        if (p.length !== 3) return [];
        var discriminant = add(mul(p[1], p[1]), neg(mul(number(4), mul(p[2], p[0]))));
        if (discriminant.n < 0) return [];
        var a = numeric(p[2]), b = numeric(p[1]), c = numeric(p[0]), square = Math.sqrt(numeric(discriminant));
        if (!discriminant.n) return [-b / (2 * a)];
        var stable = -.5 * (b + (b < 0 ? -square : square));
        return [stable / a, c / stable];
      }
      var simplified = fraction(model.ast), holes = [];
      function guard(n) {
        if (n.op === '*') { guard(n.a); guard(n.b); return; }
        if (n.op === '^' && Number.isInteger(constant(n.b)) && constant(n.b) > 0) { guard(n.a); return; }
        var p = fraction(n).n;
        // Remove every multiplicity that still gives a pole after cancellation.
        while (p.length > 1) { var shared = common(p, simplified.d); if (shared.length === 1) break; p = quotient(p, shared)[0]; }
        roots(p).forEach(function (x) {
          if (!Number.isFinite(x) || x < min || x > max || holes.some(function (point) { return point[0] === x; }) || holes.length >= 32) return;
          var denominator = evaluate(simplified.d, x), y = evaluate(simplified.n, x) / denominator;
          if (denominator && Number.isFinite(y) && Math.abs(y) <= 1e12) holes.push([x === 0 ? 0 : x, y === 0 ? 0 : y]);
        });
      }
      model.guards.forEach(guard);
      return holes.sort(function (a, b) { return a[0] - b[0]; });
    } catch (error) { return []; } // Unproved cases retain conservative numeric gaps only.
  }
  function sample(model, min, max, params, viewport) {
    min = Number(min); max = Number(max); params = params || {};
    if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max || Math.abs(min) > 10000 || Math.abs(max) > 10000 || max - min > 20000 || max - min < 1e-8) fail('横轴范围需递增，介于 -10000 与 10000。');
    model.parameters.forEach(function (p) { var n = Object.prototype.hasOwnProperty.call(params, p) ? Number(params[p]) : 1; if (!Number.isFinite(n) || Math.abs(n) > 100) fail('参数需在 -100 到 100 之间。'); });
    if (model.kind === 'inequality') return sampleInequality(model, min, max, params, viewport);
    if (model.branches) {
      var combined = { points: [], segments: [], holes: [], count: 0 };
      model.branches.forEach(function (ast) {
        var data = sample({ kind: model.kind, ast: ast, originalAst: model.originalAst, parameters: model.parameters, guards: model.guards, domains: model.domains }, min, max, params);
        combined.segments = combined.segments.concat(data.segments); combined.holes = combined.holes.concat(data.holes); combined.count += data.count;
      });
      return combined;
    }
    var points = [], segments = [], active = [];
    if (model.kind === 'sequence') {
      var first = Math.max(1, Math.ceil(min)), last = Math.floor(max);
      if (last - first + 1 > LIMIT.points) fail('数列最多显示 500 个整数项，请缩小范围。');
      for (var n = first; n <= last; n++) { var yn = value(model.ast, n, params); if (Number.isFinite(yn)) points.push([n, yn]); }
      return { points: points, segments: [], holes: [], count: points.length };
    }
    function separated(left, right) {
      return model.domains.some(function (d) { var bounds = interval(d.ast, left, right, params); return d.strict ? bounds[0] <= 0 : bounds[0] < 0; }) || model.guards.some(function (g) {
        var bounds = interval(g, left, right, params);
        if (bounds[0] <= 0 && bounds[1] >= 0) return true;
        var a = value(g, left, params), b = value(g, right, params), mid = value(g, (left + right) / 2, params);
        return ![a, b, mid].every(Number.isFinite) || a === 0 || b === 0 || mid === 0 || a * b < 0 || a * mid < 0 || mid * b < 0;
      });
    }
    var previous;
    for (var j = 0; j <= LIMIT.samples; j++) {
      var x = min + (max - min) * j / LIMIT.samples, y = value(model.ast, x, params, undefined, !!model.originalAst), valid = Number.isFinite(y) && Math.abs(y) <= 1e12 && (!model.originalAst || Number.isFinite(value(model.originalAst, x, params, y, true)));
      if (!valid || (previous && separated(previous[0], x))) { if (active.length > 1) segments.push(active); active = []; }
      if (valid) active.push([x, y]);
      previous = valid ? [x, y] : null;
    }
    if (active.length > 1) segments.push(active);
    return { points: [], segments: segments, holes: removableHoles(model, min, max, params), count: segments.reduce(function (n, s) { return n + s.length; }, 0) };
  }
  function sampleInequality(model, min, max, params, viewport) {
    var box = viewport || [min, 6, max, -6], top = Number(box[1]), bottom = Number(box[3]);
    if (box.length !== 4 || ![top, bottom].every(Number.isFinite) || top <= bottom || top - bottom < 1e-8 || Math.abs(top) > 10000 || Math.abs(bottom) > 10000) fail('区域视窗的纵轴需在 -10000 到 10000 内；请重置视图或缩小范围。');
    var out = { kind: 'inequality', polygons: [], boundaries: [], markers: [], segments: [], points: [], holes: [], count: 0, emptyNote: '' };
    function boundary(points, inclusive) { if (points.length > 1) { out.boundaries.push({ points: points, inclusive: inclusive }); out.segments.push(points); } }
    function polygon(points) {
      // Skip degenerate fills; border-only equality strips remain explicit below.
      if (points.some(function (p) { return p[1] !== points[0][1]; }) && points.some(function (p) { return p[0] !== points[0][0]; })) { points.push(points[0].slice()); out.polygons.push(points); }
    }
    if (model.axis === 'x') {
      var lower = -Infinity, upper = Infinity, lowerInclusive = true, upperInclusive = true;
      model.bounds.forEach(function (b) {
        var x = value(b.model.ast, 0, params);
        if (!Number.isFinite(x)) fail('当前参数下的区间端点没有有限实数值，请调整端点或参数。');
        if (b.side === 'lower') { lower = x; lowerInclusive = b.inclusive; } else { upper = x; upperInclusive = b.inclusive; }
      });
      if (lower > upper || lower === upper && (!lowerInclusive || !upperInclusive)) { out.emptyNote = '按当前参数，这个一元区间为空。'; return out; }
      var left = Math.max(min, lower), right = Math.min(max, upper);
      if (left < right) polygon([[left, bottom], [right, bottom], [right, top], [left, top]]);
      [[lower, lowerInclusive], [upper, upperInclusive]].forEach(function (p, i) {
        if (p[0] < min || p[0] > max || !Number.isFinite(p[0]) || i && lower === upper) return;
        boundary([[p[0], bottom], [p[0], top]], p[1]);
        if (bottom <= 0 && top >= 0) out.markers.push({ point: [p[0], 0], inclusive: p[1] });
      });
      if (lower === upper) out.emptyNote = '当前区间退化为一条含边界的竖直线，没有二维内部。';
    } else {
      var data = sample(model.boundary, min, max, params), edge = model.side === 'above' ? top : bottom;
      out.holes = data.holes.filter(function (p) { return p[1] >= bottom && p[1] <= top; });
      data.segments.forEach(function (segment) {
        var clipped = [], dense = [segment[0]];
        // Add exact crossings of the sampled line with the clip edges before
        // clamping; otherwise a far-offscreen sample could shift the visible cut.
        for (var i = 1; i < segment.length; i++) {
          var a = segment[i - 1], b = segment[i], cuts = [];
          if (a[1] !== b[1]) [bottom, top].forEach(function (y) { var t = (y - a[1]) / (b[1] - a[1]); if (t > 0 && t < 1) cuts.push([t, [a[0] + t * (b[0] - a[0]), y]]); });
          cuts.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) { dense.push(c[1]); }); dense.push(b);
        }
        dense.forEach(function (p) {
          if (p[1] >= bottom && p[1] <= top) clipped.push(p);
          else { boundary(clipped, model.inclusive); clipped = []; }
        }); boundary(clipped, model.inclusive);
        var fill = dense.map(function (p) { return [p[0], Math.max(bottom, Math.min(top, p[1]))]; });
        fill.push([segment[segment.length - 1][0], edge], [segment[0][0], edge]); polygon(fill);
      });
      if (out.polygons.length > LIMIT.regionPieces || out.boundaries.length > LIMIT.regionPieces) fail('当前视窗断段过多，已停止区域绘制；请缩小横轴范围。');
    }
    out.count = out.polygons.length + out.boundaries.length;
    return out;
  }
  function inspect(source) {
    try { var model = parse(source); return { model: model, formula: model.formula, editable: false, error: '' }; }
    catch (e) { return { model: null, formula: String(source || '').trim(), editable: !!e.editable, error: e.message }; }
  }
  function candidate(source) { return inspect(source).model; }
  global.MathPlot = { parse: parse, candidate: candidate, inspect: inspect, normalize: normalize, sample: sample, value: value, limits: LIMIT };
})(typeof window === 'undefined' ? globalThis : window);
