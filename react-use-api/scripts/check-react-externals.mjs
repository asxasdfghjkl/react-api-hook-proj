import { readFile } from 'node:fs/promises';

const bundle = await readFile(
	new URL('../lib/index.es.js', import.meta.url),
	'utf8',
);

if (
	bundle.includes('ReactCurrentDispatcher') ||
	bundle.includes('__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED')
) {
	throw new Error('React JSX runtime was bundled instead of externalized');
}

if (!bundle.includes('from "react"')) {
	throw new Error('ES module bundle does not externalize React');
}
