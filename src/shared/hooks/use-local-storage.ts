"use client";

import * as React from "react";

/**
 * LocalStorage 状态 hook，SSR 安全。
 * 用于未登录草稿、临时测算结果等可丢失的轻量数据。
 */
export function useLocalStorageState<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const [state, setState] = React.useState<T>(initialValue);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        setState(JSON.parse(raw) as T);
      }
    } catch {
      // 忽略解析错误
    }
    setHydrated(true);
  }, [key]);

  const setValue = React.useCallback(
    (value: T | ((prev: T) => T)) => {
      setState((prev) => {
        const next =
          typeof value === "function"
            ? (value as (p: T) => T)(prev)
            : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // 忽略写入失败（隐私模式等）
        }
        return next;
      });
    },
    [key],
  );

  // hydration 前返回初始值，避免水合不匹配
  return [hydrated ? state : initialValue, setValue];
}
