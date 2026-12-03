import e from "axios";
import t, * as n from "react";
// src/internal/cache.ts
var r = 100, i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map();
function o(e) {
	e ? i.delete(e) : i.clear();
}
function s(e, t) {
	for (i.delete(e), i.set(e, t); i.size > r;) {
		let e = i.keys().next().value;
		if (e === void 0) break;
		i.delete(e);
	}
}
// src/ApiError.ts
var c = class extends Error {
	code = "ERR_CANCELED";
	__CANCEL__ = !0;
	constructor(e = "Request aborted") {
		super(e), this.name = "ApiAbortError";
	}
}, l = class extends Error {
	statusCode;
	constructor(e) {
		super("Response was rejected by onResponse"), this.statusCode = e, this.name = "ApiResponseFilteredError";
	}
}, u = class extends Error {
	cause;
	constructor(e) {
		super("A request handler threw", { cause: e instanceof Error ? e : void 0 }), this.cause = e, this.name = "ApiHandlingError";
	}
};
// src/ErrorReason.ts
function d(t) {
	if (t instanceof l) return {
		reason: "filtered",
		statusCode: t.statusCode
	};
	if (t instanceof c || e.isCancel(t)) return { reason: "canceled" };
	if (t instanceof u) return { reason: "handling" };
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
		throw new u(e);
	}
}
// src/internal/http.ts
async function g(t, n, r, i) {
	let a = 0;
	for (;;) try {
		return await i(await e(t));
	} catch (e) {
		let t = d(e);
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
		throw new u(e);
	}
	if (!n) throw new l(e.status);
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
		Authorization: "Bearer " + a.accessToken
	}), typeof a.onBeforeRequest == "function" && (o = h(() => a.onBeforeRequest(o))), typeof n.onBeforeRequest == "function" && (o = h(() => n.onBeforeRequest(o)));
	let s = t.requestConfig?.timeout ?? n.timeout ?? a.timeout;
	return typeof s == "number" && s > 0 && (o.timeout = s), o;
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
	let n = t.useContext(x), [r, l] = t.useState(e.initialValue), [m, S] = t.useState(f.NotInit), [C, T] = t.useState({ id: 0 }), E = t.useRef(0), O = t.useRef(null), A = t.useRef(void 0), j = t.useRef(e);
	t.useEffect(() => {
		j.current = e;
	});
	let M = t.useCallback((e) => {
		A.current !== void 0 && (clearTimeout(A.current), A.current = void 0);
		let t = O.current;
		t && !t.deferred.settled && t.deferred.reject(new c());
		let n = y();
		n.promise.catch(k);
		let r = ++E.current;
		O.current = {
			id: r,
			deferred: n
		};
		let i = () => (T({
			id: r,
			params: e
		}), n.promise), a = j.current.debounce;
		return typeof a == "number" ? (A.current = setTimeout(() => {
			A.current = void 0, i();
		}, a), n.promise) : i();
	}, []);
	if (t.useEffect(() => () => {
		A.current !== void 0 && (clearTimeout(A.current), A.current = void 0);
		let e = O.current;
		e && !e.deferred.settled && e.deferred.reject(new c());
	}, []), t.useEffect(() => {
		if (C.id === 0) return;
		let e = O.current;
		if (!e || e.id !== C.id) return;
		let t = j.current, r = e.deferred, m = C.params ?? {}, y = m.api?.method ?? t.method, x = D(n.baseUrl, t.url, m.params), T = w(m.api?.cacheKey === void 0 ? t.cacheKey : m.api.cacheKey, x, y, m.query, m.body), E = w(m.api?.parallelKey === void 0 ? t.parallelKey : m.api.parallelKey, x, y, m.query, m.body), k = (e) => {
			if (r.settled) return;
			let n = d(e);
			S(f.Error);
			try {
				t.onError?.(e, l, n);
			} catch (e) {
				r.reject(new u(e));
				return;
			}
			r.reject(e);
		}, A = (e) => {
			if (r.settled) return;
			let n;
			try {
				n = t.onSuccess ? h(() => t.onSuccess(e.data, e, m)) : e.data;
			} catch (e) {
				k(e);
				return;
			}
			l(n), S(f.Loaded), r.resolve(n);
		}, M = m.api?.clearCache;
		if (typeof M == "string" && M && o(M), T !== null) {
			let e = i.get(T);
			if (e) {
				A(e);
				return;
			}
		}
		S(f.Pending);
		let N = E === null ? void 0 : a.get(E);
		if (!N) {
			let e = new AbortController(), r;
			try {
				r = v(e, m, t, x, y, n);
			} catch (e) {
				k(e);
				return;
			}
			let i = new b(e);
			N = i, E !== null && a.set(E, i);
			let o = Math.max(0, Number(t.retry) || 0), c = t.retryOn ?? p;
			g(r, o, c, (e) => _(e, n)).then((e) => {
				T !== null && s(T, e), i.next(e);
			}).catch((e) => i.error(e)).finally(() => {
				E !== null && a.get(E) === i && a.delete(E);
			});
		}
		let P = N.subscribe(A, k);
		return () => {
			P(), N.subscriptions === 0 && E !== null && a.get(E) === N && a.delete(E), r.settled || r.reject(new c());
		};
	}, [C.id]), e.suspense && m === f.Pending) {
		let e = O.current;
		if (e) throw e.deferred.promise;
	}
	return [
		r,
		m,
		M
	];
}
var k = () => void 0, A = ({ config: e, children: t }) => /* @__PURE__ */ n.createElement(x.Provider, {
	value: e,
	children: t
});
export { c as ApiAbortError, u as ApiHandlingError, l as ApiResponseFilteredError, f as LoadingState, x as UseApiContext, A as UseApiProvider, o as clearApiCache, p as defaultRetryOn, d as getErrorReason, O as useApi };
