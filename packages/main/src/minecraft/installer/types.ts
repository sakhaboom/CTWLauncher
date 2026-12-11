import { Task } from "@xmcl/task";






export interface FileError extends Error {
  file?: string;
  algorithm?: string;
}



export interface NetworkTimeoutError extends Error {
  code: "UND_ERR_CONNECT_TIMEOUT";
}



export interface ChecksumNotMatchError extends Error {
  name: "ChecksumNotMatchError";
  algorithm?: string;
  file?: string;
}



export interface ErrorWithMessage extends Error {
  message: string;
}



export function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as ErrorWithMessage).message === "string"
  );
}



export function isFileError(error: unknown): error is FileError {
  return (
    typeof error === "object" &&
    error !== null &&
    "file" in error &&
    typeof (error as FileError).file === "string"
  );
}



export function isNetworkTimeoutError(
  error: unknown
): error is NetworkTimeoutError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as NetworkTimeoutError).code === "UND_ERR_CONNECT_TIMEOUT"
  );
}



export function isChecksumNotMatchError(
  error: unknown
): error is ChecksumNotMatchError {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as ChecksumNotMatchError).name === "ChecksumNotMatchError"
  );
}



export type InstallationError =
  | FileError
  | NetworkTimeoutError
  | ChecksumNotMatchError
  | Error;






export type TaskUpdateCallback<T = unknown> = (task: Task<T>) => void;



export type TaskFailedCallback<T = unknown> = (
  task: Task<T>,
  error: InstallationError
) => void;



export interface TaskExecutionOptions<T = unknown> {
  onUpdate?: TaskUpdateCallback<T>;
  onFailed?: TaskFailedCallback<T>;
}



export interface AgentConfig {
  connections: number;
  pipelining: number;
  connectTimeout: number;
  requestTimeout?: number;
}
