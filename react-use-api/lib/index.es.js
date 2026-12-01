import e from "axios";
import t, * as n from "react";
// src/LoadingState.ts
var r = /* @__PURE__ */ function(e) {
	return e[e.NotInit = -1] = "NotInit", e[e.Pending = 0] = "Pending", e[e.Loaded = 1] = "Loaded", e[e.Error = 2] = "Error", e;
}({}), i = () => void 0;
function a() {
	let e = i, t = i;
	return {
		promise: new Promise((n, r) => {
			e = n, t = r;
		}),
		resolve: e,
		reject: t
	};
}
// src/internal/RequestSubject.ts
var o = class {
	abortController;
	get subscriptions() {
		return this.#e.length;
	}
	constructor(e) {
		this.abortController = e;
	}
	#e = [];
	subscribe(e, t) {
		let n = {
			onNext: e,
			onError: t
		};
		return this.#e.push(n), () => {
			let e = this.#e.indexOf(n);
			this.#e.splice(e, 1), this.#e.length === 0 && this.abortController.abort();
		};
	}
	next(e) {
		for (let t of this.#e) try {
			t.onNext(e);
		} catch (e) {
			if (t.onError) t.onError(e);
			else throw e;
		}
	}
	error(e) {
		for (let t of this.#e) t.onError?.(e);
	}
}, s = t.createContext({});
// src/utilities/url.ts
function c(...e) {
	let t = /^\/|\/$/g;
	return e.map((e) => e.replace(t, "")).join("/");
}
// src/useApi.ts
var l = {}, u = {};
function d(e) {
	e ? delete l[e] : l = {};
}
function f(n) {
	let i = t.useContext(s), [c, d] = t.useState(n.initialValue), [f, h] = t.useState(r.NotInit), [g, _] = t.useState({ trigger: 0 }), v = t.useRef(a()), y = t.useRef(void 0), b = t.useRef(0), x = t.useCallback((e) => {
		let t = () => (_({
			...e,
			trigger: +/* @__PURE__ */ new Date()
		}), v.current = a(), v.current.promise);
		return typeof n.debounce == "number" ? (y.current &&= (clearTimeout(y.current), void 0), new Promise((e, r) => {
			y.current = window.setTimeout(() => t().then(e).catch(r), n.debounce);
		})) : t();
	}, []);
	if (t.useEffect(() => {
		if (g.trigger === 0) return;
		let t = (e) => {
			h(r.Error), process.env.NODE_ENV === "development" && console.error(e), typeof n.onError == "function" && n.onError(e, d), v.current.reject(e);
		}, a = (e) => {
			try {
				let t = typeof n.onSuccess == "function" ? n.onSuccess(e.data, e, g) : e.data;
				d(t), h(r.Loaded), v.current.resolve(t);
			} catch (e) {
				t(e);
			}
		}, s = p(i.baseUrl, n.url, g.params), c = m(s, g.api?.cacheKey, n.cacheKey);
		if (c !== null) {
			let e = l[c];
			if (e) {
				a(e);
				return;
			}
		}
		h(r.Pending);
		let f = m(s, g.api?.parallelKey, n.parallelKey), _ = f ? u[f] : void 0;
		if (!_) {
			let t = new AbortController();
			_ = new o(t), f && (u[f] = _);
			let r = g.api?.method || n.method, a = {
				...g.requestConfig,
				url: s,
				params: {
					...g.query,
					...g.requestConfig?.params
				},
				method: r,
				data: g.body,
				signal: t.signal
			};
			i.accessToken && (a.headers = {
				...a.headers,
				Authorization: "Bearer " + i.accessToken
			}), typeof i.onBeforeRequest == "function" && (a = i.onBeforeRequest(a)), typeof n.onBeforeRequest == "function" && (a = n.onBeforeRequest(a));
			let d = () => {
				e(a).then((e) => typeof i.onResponse == "function" && !i.onResponse(e) ? null : e).then((e) => {
					e && (c && (l[c] = e), _.next(e));
				}).catch((e) => {
					Number(n.retry) > b.current ? (b.current += 1, d()) : _.error(e);
				}).finally(() => {
					f && u[f] && delete u[f];
				});
			};
			d();
		}
		let y = _.subscribe(a, t);
		return () => {
			y(), f && u[f] && delete u[f];
		};
	}, [g.trigger]), n.suspense && f === r.Pending) throw v.current.promise;
	return [
		c,
		f,
		x
	];
}
function p(e, t, n) {
	let r = t;
	if (n) for (let e in n) r = r.replaceAll(`{${e}}`, n[e]);
	return e && !/^([a-zA-z]+\:)?\/\//.test(r) && (r = c(e, r)), r;
}
function m(e, t, n) {
	let r = t === void 0 ? n : t;
	return typeof r == "string" ? r : r === !0 ? e : null;
}
// src/UseApiProvider.tsx
var h = ({ config: e, children: t }) => /* @__PURE__ */ n.createElement(s.Provider, {
	value: e,
	children: t
});
export { r as LoadingState, s as UseApiContext, h as UseApiProvider, d as clearApiCache, f as useApi };
