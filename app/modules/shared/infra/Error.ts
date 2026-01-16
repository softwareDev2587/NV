export type Error = {
    statusCode: number;
    timestamp: string;
    path: string;
    method: string;
    message: string;
    errorCode: string;
}