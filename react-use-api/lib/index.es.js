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
// src/internal/cache.ts
var s = 100, c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
function u(e) {
	e ? c.delete(e) : c.clear();
}
function d(e, t) {
	for (c.delete(e), c.set(e, t); c.size > s;) {
		let e = c.keys().next().value;
		if (e === void 0) break;
		c.delete(e);
	}
}
// src/LoadingState.ts
var f = /* @__PURE__ */ function(e) {
	return e[e.NotInit = -1] = "NotInit", e[e.Pending = 0] = "Pending", e[e.Loaded = 1] = "Loaded", e[e.Error = 2] = "Error", e;
}({}), p = ({ reason: e, statusCode: t }) => e === "network" || e === "http_server" || e === "http_client" && (t === 429 || t === 408);
function m(e, t, n, r, i) {
	return e >= t ? !1 : i(n, r);
}
// src/internal/handlers.ts
function h(e) {
	try {
		return e();
	} catch (e) {
		throw new a(e);
	}
}
// src/internal/http.ts
async function g(t, n, r, i) {
	let a = 0;
	for (;;) try {
		return await i(await e(t));
	} catch (e) {
		let t = o(e);
		if (!m(a, n, t, e, r)) throw e;
		a += 1;
	}
}
async function _(e, t) {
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
function v(e, t, n, r, i, a) {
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
	typeof s == "function" && (o = h(() => s(o)));
	let c = n.onBeforeRequest;
	typeof c == "function" && (o = h(() => c(o)));
	let l = t.requestConfig?.timeout ?? n.timeout ?? a.timeout;
	return typeof l == "number" && l > 0 && (o.timeout = l), o;
}
// src/internal/makePromise.ts
function y() {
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
var b = class {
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
}, x = t.createContext({});
// src/utilities/cacheKey.ts
function S(e) {
	if (typeof e != "object" || !e) return JSON.stringify(e) ?? "undefined";
	if (Array.isArray(e)) return `[${e.map(S).join(",")}]`;
	let t = e;
	return `{${Object.keys(t).sort().map((e) => `${JSON.stringify(e)}:${S(t[e])}`).join(",")}}`;
}
function C(e) {
	return !!e && Object.keys(e).length > 0;
}
function w(e, t, n, r, i) {
	if (typeof e == "string") return e;
	if (e !== !0) return null;
	let a = (n ?? "get").toLowerCase(), o = C(r), s = C(i);
	if (a === "get" && !o && !s) return t;
	let c = `${a} ${t}`;
	return o && (c += `?${S(r)}`), s && (c += ` ${S(i)}`), c;
}
// src/utilities/url.ts
function T(...e) {
	let t = /^\/|\/$/g;
	return e.map((e) => e.replace(t, "")).join("/");
}
var E = /^([a-zA-Z]+:)?\/\//;
function D(e, t, n) {
	let r = t;
	if (n) for (let e in n) r = r.replaceAll(`{${e}}`, n[e]);
	return e && !E.test(r) && (r = T(e, r)), r;
}
// src/useApi.ts
function O(e) {
	let n = t.useContext(x), [i, s] = t.useState(e.initialValue), [m, S] = t.useState(f.NotInit), [C, T] = t.useState({ id: 0 }), E = t.useRef(0), O = t.useRef(null), A = t.useRef(void 0), j = t.useRef(e);
	t.useEffect(() => {
		j.current = e;
	});
	let M = t.useCallback((e) => {
		A.current !== void 0 && (clearTimeout(A.current), A.current = void 0);
		let t = O.current;
		t && !t.deferred.settled && t.deferred.reject(new r());
		let n = y();
		n.promise.catch(k);
		let i = ++E.current;
		O.current = {
			id: i,
			deferred: n
		};
		let a = () => (T({
			id: i,
			params: e
		}), n.promise), o = j.current.debounce;
		return typeof o == "number" ? (A.current = setTimeout(() => {
			A.current = void 0, a();
		}, o), n.promise) : a();
	}, []);
	if (t.useEffect(() => () => {
		A.current !== void 0 && (clearTimeout(A.current), A.current = void 0);
		let e = O.current;
		e && !e.deferred.settled && e.deferred.reject(new r());
	}, []), t.useEffect(() => {
		if (C.id === 0) return;
		let e = O.current;
		if (!e || e.id !== C.id) return;
		let t = j.current, i = e.deferred, m = C.params ?? {}, y = m.api?.method ?? t.method, x = D(n.baseUrl, t.url, m.params), T = w(m.api?.cacheKey === void 0 ? t.cacheKey : m.api.cacheKey, x, y, m.query, m.body), E = w(m.api?.parallelKey === void 0 ? t.parallelKey : m.api.parallelKey, x, y, m.query, m.body), k = (e) => {
			if (i.settled) return;
			let n = o(e);
			S(f.Error);
			try {
				t.onError?.(e, s, n);
			} catch (e) {
				i.reject(new a(e));
				return;
			}
			i.reject(e);
		}, A = (e) => {
			if (i.settled) return;
			let n = t.onSuccess, r;
			try {
				r = n ? h(() => n(e.data, e, m)) : e.data;
			} catch (e) {
				k(e);
				return;
			}
			s(r), S(f.Loaded), i.resolve(r);
		}, M = m.api?.clearCache;
		if (typeof M == "string" && M && u(M), T !== null) {
			let e = c.get(T);
			if (e) {
				A(e);
				return;
			}
		}
		S(f.Pending);
		let N = E === null ? void 0 : l.get(E);
		if (!N) {
			let e = new AbortController(), r;
			try {
				r = v(e, m, t, x, y, n);
			} catch (e) {
				k(e);
				return;
			}
			let i = new b(e);
			N = i, E !== null && l.set(E, i);
			let a = Math.max(0, Number(t.retry) || 0), o = t.retryOn ?? p;
			g(r, a, o, (e) => _(e, n)).then((e) => {
				T !== null && d(T, e), i.next(e);
			}).catch((e) => i.error(e)).finally(() => {
				E !== null && l.get(E) === i && l.delete(E);
			});
		}
		let P = N.subscribe(A, k);
		return () => {
			P(), N.subscriptions === 0 && E !== null && l.get(E) === N && l.delete(E), i.settled || i.reject(new r());
		};
	}, [C.id]), e.suspense && m === f.Pending) {
		let e = O.current;
		if (e) throw e.deferred.promise;
	}
	return [
		i,
		m,
		M
	];
}
var k = () => void 0, A = ({ config: e, children: t }) => /* @__PURE__ */ n.createElement(x.Provider, { value: e }, t);
export { r as ApiAbortError, a as ApiHandlingError, i as ApiResponseFilteredError, f as LoadingState, x as UseApiContext, A as UseApiProvider, u as clearApiCache, p as defaultRetryOn, o as getErrorReason, O as useApi };
