# JSXGraph local bundle

Pinned version: 1.12.2. Selected stable release, not an unpinned CDN dependency.

Source: https://registry.npmjs.org/jsxgraph/-/jsxgraph-1.12.2.tgz
Official repository: https://github.com/jsxgraph/jsxgraph
Registry integrity: sha512-7kTscexFVBHirsBrxZFQg2hA6Mf/Pa2piojNgxHZ9i/rQfxDAaq7p8oD9/009clQTFQ9fNLUpmDKwV+84zA2Gg==

Unmodified distrib/jsxgraphcore.js and distrib/jsxgraph.css, plus LICENSE.MIT.
Distributed under the project's offered MIT license. Original bundle notice retained.
Loaded only when the user chooses a plot. There is no runtime CDN request.

The application never passes a user/model expression to JSXGraph or JessieCode.
Its separate bounded numeric AST produces coordinate arrays; JSXGraph receives
only those numbers and fixed application-authored configuration.
