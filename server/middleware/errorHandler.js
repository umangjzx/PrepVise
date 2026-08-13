function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  // Always log server-side so failures are debuggable, even though the response
  // to the client is sanitized below.
  console.error(`[${req.method} ${req.originalUrl}]`, err);

  let status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Server error";

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors || {})
      .map((e) => e.message)
      .join("; ") || "Validation failed";
  } else if (err.name === "CastError") {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "value";
    message = `That ${field} is already in use`;
  } else if (status === 500) {
    // Don't leak internal error text (stack traces, DB/collection names, etc.)
    // for genuinely unexpected errors — the details are already logged above.
    message = "Something went wrong. Please try again.";
  }

  res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
