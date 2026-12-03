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
async function g(t, n, r, i, a) {
	let s = 0;
	for (;;) try {
		return await a(await e(t));
	} catch (e) {
		let a = o(e);
		if (!m(s, n, a, e, r)) throw e;
		s += 1, await _(i, t.signal);
	}
}
function _(e, t) {
	return t?.aborted ? Promise.reject(new r()) : !e || e <= 0 ? Promise.resolve() : new Promise((n, i) => {
		let a, o = () => {
			clearTimeout(a), i(new r());
		};
		a = setTimeout(() => {
			t?.removeEventListener?.("abort", o), n();
		}, e), t?.addEventListener?.("abort", o, { once: !0 });
	});
}
async function v(e, t) {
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
function y(e, t, n, r, i, a) {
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
function b() {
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
var x = class {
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
}, S = t.createContext({});
// src/utilities/cacheKey.ts
function C(e) {
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null;
}
function w(e) {
	return typeof e != "object" || !e ? typeof e != "function" : e instanceof Date || Array.isArray(e) || C(e);
}
function T(e) {
	return e == null ? !1 : typeof e == "string" ? e.length > 0 : C(e) ? Object.keys(e).length > 0 : !Array.isArray(e) || e.length > 0;
}
function E(e) {
	if (typeof e != "object" || !e) return JSON.stringify(e) ?? "undefined";
	if (e instanceof Date) return JSON.stringify(e.toISOString());
	if (Array.isArray(e)) return `[${e.map(E).join(",")}]`;
	if (!C(e)) {
		try {
			let t = JSON.stringify(e);
			if (t !== void 0) return t;
		} catch {}
		return String(e);
	}
	let t = e;
	return `{${Object.keys(t).sort().map((e) => `${JSON.stringify(e)}:${E(t[e])}`).join(",")}}`;
}
function D(e, t, n, r, i) {
	if (typeof e == "string") return e;
	if (e !== !0) return null;
	let a = (n ?? "get").toLowerCase(), o = T(r), s = T(i);
	if (r != null && !w(r) || i != null && !w(i)) return null;
	if (a === "get" && !o && !s) return t;
	try {
		let e = `${a} ${t}`;
		return o && (e += `?${E(r)}`), s && (e += ` ${E(i)}`), e;
	} catch {
		return null;
	}
}
// src/utilities/url.ts
function O(...e) {
	let t = /^\/|\/$/g;
	return e.map((e) => e.replace(t, "")).join("/");
}
var k = /^([a-zA-Z]+:)?\/\//;
function A(e, t, n) {
	let r = t;
	if (n) for (let e in n) r = r.replaceAll(`{${e}}`, n[e]);
	return e && !k.test(r) && (r = O(e, r)), r;
}
// src/useApi.ts
function j(e) {
	let n = t.useContext(S), [i, s] = t.useState(e.initialValue), [m, _] = t.useState(f.NotInit), [C, w] = t.useState({ id: 0 }), T = t.useRef(0), E = t.useRef(null), O = t.useRef(void 0), k = t.useRef(e);
	t.useEffect(() => {
		k.current = e;
	});
	let j = t.useCallback((e) => {
		O.current !== void 0 && (clearTimeout(O.current), O.current = void 0);
		let t = E.current;
		t && !t.deferred.settled && t.deferred.reject(new r());
		let n = b();
		n.promise.catch(M);
		let i = ++T.current;
		E.current = {
			id: i,
			deferred: n
		};
		let a = () => (w({
			id: i,
			params: e
		}), n.promise), o = k.current.debounce;
		return typeof o == "number" ? (O.current = setTimeout(() => {
			O.current = void 0, a();
		}, o), n.promise) : a();
	}, []);
	if (t.useEffect(() => () => {
		O.current !== void 0 && (clearTimeout(O.current), O.current = void 0);
		let e = E.current;
		e && !e.deferred.settled && e.deferred.reject(new r());
	}, []), t.useEffect(() => {
		if (C.id === 0) return;
		let e = E.current;
		if (!e || e.id !== C.id) return;
		let t = k.current, i = e.deferred, m = C.params ?? {}, b = m.api?.method ?? t.method, S = (e) => {
			if (i.settled) return;
			let n = o(e);
			_(f.Error);
			try {
				t.onError?.(e, s, n);
			} catch (e) {
				i.reject(new a(e));
				return;
			}
			i.reject(e);
		}, w = (e) => {
			if (i.settled) return;
			let n = t.onSuccess, r;
			try {
				r = n ? h(() => n(e.data, e, m)) : e.data;
			} catch (e) {
				S(e);
				return;
			}
			s(r), _(f.Loaded), i.resolve(r);
		}, T, O, j;
		try {
			T = A(n.baseUrl, t.url, m.params), O = D(m.api?.cacheKey === void 0 ? t.cacheKey : m.api.cacheKey, T, b, m.query, m.body), j = D(m.api?.parallelKey === void 0 ? t.parallelKey : m.api.parallelKey, T, b, m.query, m.body);
		} catch (e) {
			S(e);
			return;
		}
		let M = m.api?.clearCache;
		if (typeof M == "string" && M && u(M), O !== null) {
			let e = c.get(O);
			if (e) {
				w(e);
				return;
			}
		}
		_(f.Pending);
		let N = j === null ? void 0 : l.get(j);
		if (!N) {
			let e = new AbortController(), r;
			try {
				r = y(e, m, t, T, b, n);
			} catch (e) {
				S(e);
				return;
			}
			let i = new x(e);
			N = i, j !== null && l.set(j, i);
			let a = Math.max(0, Number(t.retry) || 0), o = Math.max(0, Number(t.retryDelay) || 0), s = t.retryOn ?? p;
			g(r, a, s, o, (e) => v(e, n)).then((e) => {
				O !== null && d(O, e), i.next(e);
			}).catch((e) => i.error(e)).finally(() => {
				j !== null && l.get(j) === i && l.delete(j);
			});
		}
		let P = N.subscribe(w, S);
		return () => {
			P(), N.subscriptions === 0 && j !== null && l.get(j) === N && l.delete(j), i.settled || i.reject(new r());
		};
	}, [C.id]), e.suspense && m === f.Pending) {
		let e = E.current;
		if (e) throw e.deferred.promise;
	}
	return [
		i,
		m,
		j
	];
}
var M = () => void 0, N = ({ config: e, children: t }) => /* @__PURE__ */ n.createElement(S.Provider, { value: e }, t);
export { r as ApiAbortError, a as ApiHandlingError, i as ApiResponseFilteredError, f as LoadingState, S as UseApiContext, N as UseApiProvider, u as clearApiCache, p as defaultRetryOn, o as getErrorReason, j as useApi };
