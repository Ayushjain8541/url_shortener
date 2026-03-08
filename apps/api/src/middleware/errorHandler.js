function errorHandler(err, req, res, next) {
    console.error(err);
  
    if (err.name === "ZodError") {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Invalid request body",
        details: err.issues
      });
    }
  
    return res.status(err.statusCode || 500).json({
      error: err.code || "INTERNAL_SERVER_ERROR",
      message: err.message || "Something went wrong"
    });
  }
  
  module.exports = errorHandler;