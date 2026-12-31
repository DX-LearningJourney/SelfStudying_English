import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface WrappedResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

function isAlreadyWrapped(value: unknown): value is WrappedResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    Object.keys(value).every((k) => k === 'data' || k === 'meta')
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, WrappedResponse<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<WrappedResponse<T>> {
    return next.handle().pipe(
      map((value) => {
        if (isAlreadyWrapped(value)) {
          return value as WrappedResponse<T>;
        }
        return { data: value };
      }),
    );
  }
}
