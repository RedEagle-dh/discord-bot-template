export * from "./bot-application";
export type {
	ClassConstructor as ContainerClassConstructor,
	Provider,
	Token as ContainerToken,
} from "./container/container";
export { Container } from "./container/container";
export * from "./decorators";
export * from "./loaders/command-loader";
export * from "./loaders/event-loader";
export * from "./loaders/module-loader";
export type {
	BaseMetadata,
	ComponentMetadata,
	Constructor as ScannerConstructor,
	Handler,
} from "./metadata/metadata-scanner";
export { MetadataScanner } from "./metadata/metadata-scanner";
