import { NextResponse } from "next/server";
import {
  isPrintMarginRetryRequestAuthorized,
  retryPrintMarginSync,
  type PrintMarginRetryDependencies,
  type PrintMarginRetryOptions
} from "./printmargin.retry";

type PrintMarginRetryHandlerOptions = {
  dependencies?: PrintMarginRetryDependencies;
  env?: Record<string, string | undefined>;
  retryOptions?: PrintMarginRetryOptions;
};

export async function handlePrintMarginRetryRequest(
  request: Request,
  options: PrintMarginRetryHandlerOptions = {}
) {
  if (
    !isPrintMarginRetryRequestAuthorized(
      request.headers.get("Authorization"),
      options.env
    )
  ) {
    return NextResponse.json(
      {
        error: "Unauthorized"
      },
      {
        status: 401
      }
    );
  }

  const retry = await retryPrintMarginSync(
    options.retryOptions,
    options.dependencies
  );

  return NextResponse.json({
    retry
  });
}
