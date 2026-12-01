var _ = (e, t, n) => {
  if (!t.has(e))
    throw TypeError("Cannot " + n);
};
var a = (e, t, n) => (_(e, t, "read from private field"), n ? n.call(e) : t.get(e)), j = (e, t, n) => {
  if (t.has(e))
    throw TypeError("Cannot add the same private member more than once");
  t instanceof WeakSet ? t.add(e) : t.set(e, n);
};
import O from "axios";
import * as V from "react";
import s from "react";
var y = /* @__PURE__ */ ((e) => (e[e.NotInit = -1] = "NotInit", e[e.Pending = 0] = "Pending", e[e.Loaded = 1] = "Loaded", e[e.Error = 2] = "Error", e))(y || {});
const B = () => {
};
function k() {
  let e = B, t = B;
  return { promise: new Promise((r, l) => {
    e = r, t = l;
  }), resolve: e, reject: t };
}
var u;
class $ {
  constructor(t) {
    j(this, u, []);
    this.abortController = t;
  }
  get subscriptions() {
    return a(this, u).length;
  }
  subscribe(t, n) {
    const r = { onNext: t, onError: n };
    return a(this, u).push(r), () => {
      const l = a(this, u).indexOf(r);
      a(this, u).splice(l, 1), a(this, u).length === 0 && this.abortController.abort();
    };
  }
  next(t) {
    for (const n of a(this, u))
      try {
        n.onNext(t);
      } catch (r) {
        if (n.onError)
          n.onError(r);
        else
          throw r;
      }
  }
  error(t) {
    var n;
    for (const r of a(this, u))
      (n = r.onError) == null || n.call(r, t);
  }
}
u = new WeakMap();
const S = s.createContext({});
function F(...e) {
  const t = /^\/|\/$/g;
  return e.map((r) => r.replace(t, "")).join("/");
}
let E = {}, b = {};
function Q(e) {
  e ? delete E[e] : E = {};
}
function W(e) {
  const t = s.useContext(S), [n, r] = s.useState(e.initialValue), [l, q] = s.useState(y.NotInit), [c, T] = s.useState({
    trigger: 0
  }), R = s.useRef(k()), v = s.useRef(), w = s.useRef(0), z = s.useCallback((C) => {
    const m = () => (T({ ...C, trigger: +new Date() }), R.current = k(), R.current.promise);
    return typeof e.debounce == "number" ? (v.current && (clearTimeout(v.current), v.current = void 0), new Promise((x, h) => {
      v.current = window.setTimeout(
        () => m().then(x).catch(h),
        e.debounce
      );
    })) : m();
  }, []);
  if (s.useEffect(() => {
    var A, P, K, N;
    if (c.trigger === 0)
      return;
    const C = (o) => {
      q(y.Error), process.env.NODE_ENV === "development" && console.error(o), typeof e.onError == "function" && e.onError(o, r), R.current.reject(o);
    }, m = (o) => {
      try {
        const p = typeof e.onSuccess == "function" ? e.onSuccess(o.data, o, c) : o.data;
        r(p), q(y.Loaded), R.current.resolve(p);
      } catch (p) {
        C(p);
      }
    }, x = G(t.baseUrl, e.url, c.params), h = D(x, (A = c.api) == null ? void 0 : A.cacheKey, e.cacheKey);
    if (h !== null) {
      const o = E[h];
      if (o)
        return void m(o);
    }
    q(y.Pending);
    const i = D(
      x,
      (P = c.api) == null ? void 0 : P.parallelKey,
      e.parallelKey
    );
    let g = i ? b[i] : void 0;
    if (!g) {
      const o = new AbortController();
      g = new $(o), i && (b[i] = g);
      const p = ((K = c.api) == null ? void 0 : K.method) || e.method;
      let d = {
        ...c.requestConfig,
        url: x,
        params: { ...c.query, ...(N = c.requestConfig) == null ? void 0 : N.params },
        method: p,
        data: c.body,
        signal: o.signal
      };
      t.accessToken && (d.headers = {
        ...d.headers,
        Authorization: "Bearer " + t.accessToken
      }), typeof t.onBeforeRequest == "function" && (d = t.onBeforeRequest(d)), typeof e.onBeforeRequest == "function" && (d = e.onBeforeRequest(d));
      const U = () => {
        O(d).then(
          (f) => typeof t.onResponse == "function" && !t.onResponse(f) ? null : f
        ).then((f) => {
          !f || (h && (E[h] = f), g.next(f));
        }).catch((f) => {
          if (Number(e.retry) > w.current) {
            w.current += 1, U();
            return;
          }
          g.error(f);
        }).finally(() => {
          i && b[i] && delete b[i];
        });
      };
      U();
    }
    const I = g.subscribe(m, C);
    return () => {
      I(), i && b[i] && delete b[i];
    };
  }, [c.trigger]), e.suspense && l === y.Pending)
    throw R.current.promise;
  return [n, l, z];
}
function G(e, t, n) {
  let r = t;
  if (n)
    for (const l in n)
      r = r.replaceAll(`{${l}}`, n[l]);
  return !!e && !/^([a-zA-z]+\:)?\/\//.test(r) && (r = F(e, r)), r;
}
function D(e, t, n) {
  const r = t !== void 0 ? t : n;
  return typeof r == "string" ? r : r === !0 ? e : null;
}
const X = ({ config: e, children: t }) => /* @__PURE__ */ V.createElement(S.Provider, {
  value: e,
  children: t
});
export {
  y as LoadingState,
  S as UseApiContext,
  X as UseApiProvider,
  Q as clearApiCache,
  W as useApi
};
