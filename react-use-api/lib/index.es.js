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
};
// src/ErrorReason.ts
function o(t) {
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
var s = ({ reason: e, statusCode: t }) => e === "network" || e === "http_server" || e === "http_client" && (t === 429 || t === 408), c = /* @__PURE__ */ function(e) {
	return e[e.NotInit = -1] = "NotInit", e[e.Pending = 0] = "Pending", e[e.Loaded = 1] = "Loaded", e[e.Error = 2] = "Error", e;
}({});
// src/internal/makePromise.ts
function l() {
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
// src/internal/RequestSubject.ts
var u = class {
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
};
// src/internal/retry.ts
function d(e, t, n, r, i) {
	return e >= t ? !1 : i(n, r);
}
// src/UseApiContext.ts
var f = t.createContext({});
// src/utilities/cacheKey.ts
function p(e) {
	if (typeof e != "object" || !e) return JSON.stringify(e) ?? "undefined";
	if (Array.isArray(e)) return `[${e.map(p).join(",")}]`;
	let t = e;
	return `{${Object.keys(t).sort().map((e) => `${JSON.stringify(e)}:${p(t[e])}`).join(",")}}`;
}
function m(e) {
	return !!e && Object.keys(e).length > 0;
}
function h(e, t, n, r, i) {
	if (typeof e == "string") return e;
	if (e !== !0) return null;
	let a = (n ?? "get").toLowerCase(), o = m(r), s = m(i);
	if (a === "get" && !o && !s) return t;
	let c = `${a} ${t}`;
	return o && (c += `?${p(r)}`), s && (c += ` ${p(i)}`), c;
}
// src/utilities/url.ts
function g(...e) {
	let t = /^\/|\/$/g;
	return e.map((e) => e.replace(t, "")).join("/");
}
var _ = /^([a-zA-Z]+:)?\/\//;
function v(e, t, n) {
	let r = t;
	if (n) for (let e in n) r = r.replaceAll(`{${e}}`, n[e]);
	return e && !_.test(r) && (r = g(e, r)), r;
}
// src/useApi.ts
var y = 100, b = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map();
function S(e) {
	e ? b.delete(e) : b.clear();
}
function C(e) {
	let n = t.useContext(f), [i, d] = t.useState(e.initialValue), [p, m] = t.useState(c.NotInit), [g, _] = t.useState({ id: 0 }), y = t.useRef(0), S = t.useRef(null), C = t.useRef(void 0), A = t.useRef(e);
	t.useEffect(() => {
		A.current = e;
	});
	let j = t.useCallback((e) => {
		C.current !== void 0 && (clearTimeout(C.current), C.current = void 0);
		let t = S.current;
		t && !t.deferred.settled && t.deferred.reject(new r());
		let n = l();
		n.promise.catch(k);
		let i = ++y.current;
		S.current = {
			id: i,
			deferred: n
		};
		let a = () => (_({
			id: i,
			params: e
		}), n.promise), o = A.current.debounce;
		return typeof o == "number" ? (C.current = setTimeout(() => {
			C.current = void 0, a();
		}, o), n.promise) : a();
	}, []);
	if (t.useEffect(() => () => {
		C.current !== void 0 && (clearTimeout(C.current), C.current = void 0);
		let e = S.current;
		e && !e.deferred.settled && e.deferred.reject(new r());
	}, []), t.useEffect(() => {
		if (g.id === 0) return;
		let e = S.current;
		if (!e || e.id !== g.id) return;
		let t = A.current, i = e.deferred, l = g.params ?? {}, f = l.api?.method ?? t.method, p = v(n.baseUrl, t.url, l.params), _ = h(l.api?.cacheKey === void 0 ? t.cacheKey : l.api.cacheKey, p, f, l.query, l.body), y = h(l.api?.parallelKey === void 0 ? t.parallelKey : l.api.parallelKey, p, f, l.query, l.body), C = (e) => {
			if (i.settled) return;
			let n = o(e);
			m(c.Error);
			try {
				t.onError?.(e, d, n);
			} catch (e) {
				i.reject(new a(e));
				return;
			}
			i.reject(e);
		}, k = (e) => {
			if (i.settled) return;
			let n;
			try {
				n = t.onSuccess ? O(() => t.onSuccess(e.data, e, l)) : e.data;
			} catch (e) {
				C(e);
				return;
			}
			d(n), m(c.Loaded), i.resolve(n);
		};
		if (_ !== null) {
			let e = b.get(_);
			if (e) {
				k(e);
				return;
			}
		}
		m(c.Pending);
		let j = y === null ? void 0 : x.get(y);
		if (!j) {
			let e = new AbortController(), r;
			try {
				r = E(e, l, t, p, f, n);
			} catch (e) {
				C(e);
				return;
			}
			let i = new u(e);
			j = i, y !== null && x.set(y, i);
			let a = Math.max(0, Number(t.retry) || 0), o = t.retryOn ?? s;
			w(r, a, o, (e) => T(e, n)).then((e) => {
				_ !== null && D(_, e), i.next(e);
			}).catch((e) => i.error(e)).finally(() => {
				y !== null && x.get(y) === i && x.delete(y);
			});
		}
		let M = j.subscribe(k, C);
		return () => {
			M(), j.subscriptions === 0 && y !== null && x.get(y) === j && x.delete(y), i.settled || i.reject(new r());
		};
	}, [g.id]), e.suspense && p === c.Pending) {
		let e = S.current;
		if (e) throw e.deferred.promise;
	}
	return [
		i,
		p,
		j
	];
}
async function w(t, n, r, i) {
	let a = 0;
	for (;;) try {
		return await i(await e(t));
	} catch (e) {
		let t = o(e);
		if (!d(a, n, t, e, r)) throw e;
		a += 1;
	}
}
async function T(e, t) {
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
function E(e, t, n, r, i, a) {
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
		Authorization: "Bearer " + a.accessToken
	}), typeof a.onBeforeRequest == "function" && (o = O(() => a.onBeforeRequest(o))), typeof n.onBeforeRequest == "function" && (o = O(() => n.onBeforeRequest(o)));
	let s = t.requestConfig?.timeout ?? n.timeout ?? a.timeout;
	return typeof s == "number" && s > 0 && (o.timeout = s), o;
}
function D(e, t) {
	for (b.delete(e), b.set(e, t); b.size > y;) {
		let e = b.keys().next().value;
		if (e === void 0) break;
		b.delete(e);
	}
}
function O(e) {
	try {
		return e();
	} catch (e) {
		throw new a(e);
	}
}
var k = () => void 0, A = ({ config: e, children: t }) => /* @__PURE__ */ n.createElement(f.Provider, {
	value: e,
	children: t
});
export { r as ApiAbortError, a as ApiHandlingError, i as ApiResponseFilteredError, c as LoadingState, f as UseApiContext, A as UseApiProvider, S as clearApiCache, s as defaultRetryOn, o as getErrorReason, C as useApi };
