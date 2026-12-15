"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  type CachedQuery,
  type QuerySnapshot,
  queryKey,
} from "@/services/api/query-cache";

const disabledSnapshot: QuerySnapshot<never> = {
  data: undefined,
  error: undefined,
  isFetching: false,
  revision: 0,
};
const getDisabledSnapshot = () => disabledSnapshot;
const subscribeDisabled = () => () => {};

export function useCachedQuery<Args extends unknown[], Result>(
  query: CachedQuery<Args, Result> | null,
  ...args: Args
) {
  const key = queryKey(args);
  const stableArgs = useMemo(() => JSON.parse(key) as Args, [key]);
  const getSnapshot = useCallback(
    () => query?.getSnapshot(...stableArgs) ?? disabledSnapshot,
    [query, stableArgs],
  );
  const snapshot = useSyncExternalStore(
    query?.subscribe ?? subscribeDisabled,
    getSnapshot,
    query?.getServerSnapshot ?? getDisabledSnapshot,
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: Revalida quando uma mutação ou troca de sessão altera a revisão.
  useEffect(() => {
    if (!query) return;
    void query.fetch(...stableArgs).catch(() => {
      // O erro fica no snapshot; dados anteriores continuam disponíveis.
    });
  }, [query, stableArgs, snapshot.revision]);

  const refresh = useCallback(
    () =>
      query?.refresh(...stableArgs).catch(() => undefined) ??
      Promise.resolve(undefined),
    [query, stableArgs],
  );

  return {
    ...snapshot,
    isLoading:
      query !== null &&
      snapshot.data === undefined &&
      (snapshot.isFetching || snapshot.error === undefined),
    refresh,
  };
}
