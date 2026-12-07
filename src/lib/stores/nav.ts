// The site's pages, for the nav bar.

import { resolve } from '$app/paths';

export const LINKS = [
	{ route: '/', href: resolve('/'), label: '總譜 Score' },
	{ route: '/config', href: resolve('/config'), label: '設定 Config' }
] as const;
