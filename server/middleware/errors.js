export function notFound(_req, res) {
  return res.status(404).json({ message: "The requested resource was not found." });
}

export function errorHandler(error, _req, res, _next) {
  if (error.type === "entity.parse.failed" || (error.statusCode === 400 && error instanceof SyntaxError)) {
    return res.status(400).json({ message: "The request body must be valid JSON." });
  }

  if (error.status === 413 || error.type === "entity.too.large") {
    return res.status(413).json({ message: "The request body is too large." });
  }

  if (error.statusCode >= 400 && error.statusCode < 500) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  if (error.name === "ZodError") {
    return res.status(400).json({ message: error.issues[0]?.message || "Please check your input." });
  }

  if ([7, "permission-denied", "firestore/permission-denied"].includes(error.code)) {
    console.error("Firestore permission error:", error);
    return res.status(500).json({ message: "The database rejected the operation. Check the service account permissions." });
  }

  if ([4, 8, 10, 13, 14, "deadline-exceeded", "resource-exhausted", "aborted", "internal", "unavailable"].includes(error.code)) {
    console.error("Firestore operation failed:", error);
    return res.status(503).json({ message: "The database service is temporarily unavailable. Please try again." });
  }

  console.error(error);
  return res.status(500).json({ message: "Something went wrong. Please try again." });
}
