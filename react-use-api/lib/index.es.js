import e from "axios";
import t, * as n from "react";
// src/ApiError.ts
var r = class extends Error {
	code = "ERR_CANCELED";
	__CANCEL__ = !0;
	constructor(e = "Request aborted") {
		super(e), this.name = "ApiAbortError";
	}
}, i = class extends Error {
	statusCode;
	constructor(e) {
		super("Response was rejected by onResponse"), this.statusCode = e, this.name = "ApiResponseFilteredError";
	}
}, a = class extends Error {
	cause;
	constructor(e) {
		super("A request handler threw", { cause: e instanceof Error ? e : void 0 }), this.cause = e, this.name = "ApiHandlingError";
	}
}, o = 100, s = class {
	cacheLimit;
	cache = /* @__PURE__ */ new Map();
	parallel = /* @__PURE__ */ new Map();
	constructor(e = o) {
		this.cacheLimit = e;
	}
	has(e) {
		return this.cache.has(e);
	}
	read(e) {
		let t = this.cache.get(e);
		if (t !== void 0) return this.cache.delete(e), this.cache.set(e, t), t;
	}
	write(e, t) {
		for (this.cache.delete(e), this.cache.set(e, t); this.cache.size > this.cacheLimit;) {
			let e = this.cache.keys().next().value;
			if (e === void 0) break;
			this.cache.delete(e);
		}
	}
	delete(e) {
		return this.cache.delete(e);
	}
	clear(e) {
		e ? this.cache.delete(e) : this.cache.clear();
	}
	keys() {
		return [...this.cache.keys()];
	}
	get size() {
		return this.cache.size;
	}
}, c = new s();
function l(e) {
	c.clear(e);
}
// src/ErrorReason.ts
function u(t) {
	if (t instanceof i) return {
		reason: "filtered",
		statusCode: t.statusCode
	};
	if (t instanceof r || e.isCancel(t)) return { reason: "canceled" };
	if (t instanceof a) return { reason: "handling" };
	if (e.isAxiosError(t)) {
		if (t.code === "ERR_CANCELED") return { reason: "canceled" };
		if (t.code === "ECONNABORTED" || t.code === "ETIMEDOUT") return { reason: "timeout" };
		let e = t.response?.status;
		return typeof e == "number" ? {
			reason: e >= 500 ? "http_server" : "http_client",
			statusCode: e
		} : { reason: "network" };
	}
	return { reason: "unexpected" };
}
// src/LoadingState.ts
var d = /* @__PURE__ */ function(e) {
	return e[e.NotInit = -1] = "NotInit", e[e.Pending = 0] = "Pending", e[e.Loaded = 1] = "Loaded", e[e.Error = 2] = "Error", e;
}({}), f = ({ reason: e, statusCode: t }) => e === "network" || e === "http_server" || e === "http_client" && (t === 429 || t === 408);
function p(e, t, n, r, i) {
	return e >= t ? !1 : i(n, r);
}
// src/internal/makePromise.ts
function m() {
	let e, t, n = !1;
	return {
		promise: new Promise((n, r) => {
			e = n, t = r;
		}),
		get settled() {
			return n;
		},
		resolve(t) {
			n || (n = !0, e(t));
		},
		reject(e) {
			n || (n = !0, t(e));
		}
	};
}
// src/utilities/cacheKey.ts
function h(e) {
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null;
}
function g(e) {
	return typeof e != "object" || !e ? typeof e != "function" : e instanceof Date || Array.isArray(e) || h(e);
}
function _(e) {
	return e == null ? !1 : typeof e == "string" ? e.length > 0 : h(e) ? Object.keys(e).length > 0 : !Array.isArray(e) || e.length > 0;
}
function v(e) {
	if (typeof e != "object" || !e) return JSON.stringify(e) ?? "undefined";
	if (e instanceof Date) return JSON.stringify(e.toISOString());
	if (Array.isArray(e)) return `[${e.map(v).join(",")}]`;
	if (!h(e)) {
		try {
			let t = JSON.stringify(e);
			if (t !== void 0) return t;
		} catch {}
		return String(e);
	}
	let t = e;
	return `{${Object.keys(t).sort().map((e) => `${JSON.stringify(e)}:${v(t[e])}`).join(",")}}`;
}
function y(e, t, n, r, i) {
	if (typeof e == "string") return e;
	if (e !== !0) return null;
	let a = (n ?? "get").toLowerCase(), o = _(r), s = _(i);
	if (r != null && !g(r) || i != null && !g(i)) return null;
	if (a === "get" && !o && !s) return t;
	try {
		let e = `${a} ${t}`;
		return o && (e += `?${v(r)}`), s && (e += ` ${v(i)}`), e;
	} catch {
		return null;
	}
}
// src/utilities/url.ts
function b(...e) {
	let t = /^\/|\/$/g;
	return e.map((e) => e.replace(t, "")).join("/");
}
var x = /^([a-zA-Z]+:)?\/\//;
function S(e, t, n) {
	let r = t;
	if (n) for (let e in n) r = r.replaceAll(`{${e}}`, n[e]);
	return e && !x.test(r) && (r = b(e, r)), r;
}
// src/internal/handlers.ts
function C(e) {
	try {
		return e();
	} catch (e) {
		throw new a(e);
	}
}
// src/internal/http.ts
async function w(t, n, r, i, a) {
	let o = 0;
	for (;;) try {
		return await a(await e(t));
	} catch (e) {
		let a = u(e);
		if (!p(o, n, a, e, r)) throw e;
		o += 1, await T(i, t.signal);
	}
}
function T(e, t) {
	return t?.aborted ? Promise.reject(new r()) : !e || e <= 0 ? Promise.resolve() : new Promise((n, i) => {
		let a, o = () => {
			clearTimeout(a), i(new r());
		};
		a = setTimeout(() => {
			t?.removeEventListener?.("abort", o), n();
		}, e), t?.addEventListener?.("abort", o, { once: !0 });
	});
}
async function E(e, t) {
	if (typeof t.onResponse != "function") return e;
	let n;
	try {
		n = await t.onResponse(e);
	} catch (e) {
		throw new a(e);
	}
	if (!n) throw new i(e.status);
	return e;
}
function D(e, t, n, r, i, a) {
	let o = {
		...t.requestConfig,
		url: r,
		params: {
			...t.query,
			...t.requestConfig?.params
		},
		method: i,
		data: t.body,
		signal: e.signal
	};
	a.accessToken && (o.headers = {
		...o.headers,
		Authorization: `Bearer ${a.accessToken}`
	});
	let s = a.onBeforeRequest;
	typeof s == "function" && (o = C(() => s(o)));
	let c = n.onBeforeRequest;
	typeof c == "function" && (o = C(() => c(o)));
	let l = t.requestConfig?.timeout ?? n.timeout ?? a.timeout;
	return typeof l == "number" && l > 0 && (o.timeout = l), o;
}
// src/internal/RequestSubject.ts
var O = class {
	abortController;
	#e = [];
	constructor(e) {
		this.abortController = e;
	}
	get subscriptions() {
		return this.#e.length;
	}
	subscribe(e, t) {
		let n = {
			onNext: e,
			onError: t
		};
		this.#e.push(n);
		let r = !0;
		return () => {
			if (!r) return;
			r = !1;
			let e = this.#e.indexOf(n);
			e !== -1 && (this.#e.splice(e, 1), this.#e.length === 0 && this.abortController.abort());
		};
	}
	next(e) {
		for (let t of [...this.#e]) try {
			t.onNext(e);
		} catch (e) {
			this.#t(t, e);
		}
	}
	error(e) {
		for (let t of [...this.#e]) this.#t(t, e);
	}
	#t(e, t) {
		if (e.onError) try {
			e.onError(t);
		} catch {}
	}
}, k = () => {};
function A({ apiParams: e, params: t, config: n, store: i, deferred: o, setData: s, setLoadingState: c }) {
	let l = e.api?.method ?? t.method, p = (e) => {
		if (o.settled) return;
		let n = u(e);
		c(d.Error);
		try {
			t.onError?.(e, s, n);
		} catch (e) {
			o.reject(new a(e));
			return;
		}
		o.reject(e);
	}, m = (n) => {
		if (o.settled) return;
		let r = t.onSuccess, i;
		try {
			i = r ? C(() => r(n.data, n, e)) : n.data;
		} catch (e) {
			p(e);
			return;
		}
		s(i), c(d.Loaded), o.resolve(i);
	}, h, g, _;
	try {
		h = S(n.baseUrl, t.url, e.params), g = y(e.api?.cacheKey === void 0 ? t.cacheKey : e.api.cacheKey, h, l, e.query, e.body), _ = y(e.api?.parallelKey === void 0 ? t.parallelKey : e.api.parallelKey, h, l, e.query, e.body);
	} catch (e) {
		return p(e), k;
	}
	let v = e.api?.clearCache;
	if (typeof v == "string" && v && i.clear(v), g !== null) {
		let e = i.read(g);
		if (e) return m(e), k;
	}
	c(d.Pending);
	let b = _ === null ? void 0 : i.parallel.get(_);
	if (!b) {
		let r = new AbortController(), a;
		try {
			a = D(r, e, t, h, l, n);
		} catch (e) {
			return p(e), k;
		}
		let o = new O(r);
		b = o, _ !== null && i.parallel.set(_, o);
		let s = Math.max(0, Number(t.retry) || 0), c = Math.max(0, Number(t.retryDelay) || 0), u = t.retryOn ?? f;
		w(a, s, u, c, (e) => E(e, n)).then((e) => {
			g !== null && i.write(g, e), o.next(e);
		}).catch((e) => o.error(e)).finally(() => {
			_ !== null && i.parallel.get(_) === o && i.parallel.delete(_);
		});
	}
	let x = b.subscribe(m, p);
	return () => {
		x(), b.subscriptions === 0 && _ !== null && i.parallel.get(_) === b && i.parallel.delete(_), o.settled || o.reject(new r());
	};
}
// src/UseApiContext.ts
var j = t.createContext({
	config: {},
	store: c
});
// src/useApi.ts
function M(e) {
	let { config: n, store: i } = t.useContext(j), [a, o] = t.useState(e.initialValue), [s, c] = t.useState(d.NotInit), [l, u] = t.useState({ id: 0 }), f = t.useRef(0), p = t.useRef(null), h = t.useRef(void 0), g = t.useRef(e);
	t.useEffect(() => {
		g.current = e;
	});
	let _ = t.useCallback((e) => {
		h.current !== void 0 && (clearTimeout(h.current), h.current = void 0);
		let t = p.current;
		t && !t.deferred.settled && t.deferred.reject(new r());
		let n = m();
		n.promise.catch(N);
		let i = ++f.current;
		p.current = {
			id: i,
			deferred: n
		};
		let a = () => (u({
			id: i,
			params: e
		}), n.promise), o = g.current.debounce;
		return typeof o == "number" ? (h.current = setTimeout(() => {
			h.current = void 0, a();
		}, o), n.promise) : a();
	}, []);
	if (t.useEffect(() => () => {
		h.current !== void 0 && (clearTimeout(h.current), h.current = void 0);
		let e = p.current;
		e && !e.deferred.settled && e.deferred.reject(new r());
	}, []), t.useEffect(() => {
		if (l.id === 0) return;
		let e = p.current;
		if (e && e.id === l.id) return A({
			apiParams: l.params ?? {},
			params: g.current,
			config: n,
			store: i,
			deferred: e.deferred,
			setData: o,
			setLoadingState: c
		});
	}, [l.id]), e.suspense && s === d.Pending) {
		let e = p.current;
		if (e) throw e.deferred.promise;
	}
	return [
		a,
		s,
		_
	];
}
var N = () => void 0;
// src/useApiCache.ts
function P() {
	let { store: e } = t.useContext(j);
	return t.useMemo(() => ({
		clear: (t) => e.clear(t),
		remove: (t) => e.delete(t),
		get: (t) => e.read(t),
		getData: (t) => e.read(t)?.data,
		has: (t) => e.has(t),
		keys: () => e.keys(),
		get size() {
			return e.size;
		}
	}), [e]);
}
// src/UseApiProvider.tsx
var F = {}, I = ({ config: e, store: t, children: r }) => {
	let i = n.useMemo(() => ({
		config: e ?? F,
		store: t ?? c
	}), [e, t]);
	return /* @__PURE__ */ n.createElement(j.Provider, { value: i }, r);
};
export { r as ApiAbortError, a as ApiHandlingError, i as ApiResponseFilteredError, s as ApiStore, d as LoadingState, j as UseApiContext, I as UseApiProvider, l as clearApiCache, f as defaultRetryOn, c as defaultStore, u as getErrorReason, M as useApi, P as useApiCache };
