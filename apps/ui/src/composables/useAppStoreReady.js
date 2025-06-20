export default function useAppStoreReady() {
  const appStoreReady = ref(false);

  const { setConfig } = useAppStore();

  watchEffect(() => {
    appStoreReady.value = typeof setConfig === 'function';
    // Note: Attempts to add a check for hasScreenWidth here failed
  });

  return { appStoreReady };
}
