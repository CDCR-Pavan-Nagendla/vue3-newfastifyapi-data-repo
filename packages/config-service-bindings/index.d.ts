interface configOptions {
  serviceBindingRoot?: string,
  logger?: any;
}

declare module "@cdcr/config-service-bindings" {
  export = configureServiceBindings;
  function configureServiceBindings(options?: configOptions): void;
}