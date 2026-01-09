export default class HandleResponse {
  static success(res: any, data: any, message = "Success") {
    res.status(200).json({ message, data });
  }

  static error(res: any, error: any, statusCode = 500) {
    res.status(statusCode).json({ error: error.message || error });
  }

  static notFound(res: any, message = "Resource not found") {
    res.status(404).json({ error: message });
  }

  static badRequest(res: any, message = "Bad request") {
    res.status(400).json({ error: message });
  }

  static unauthorized(res: any, message = "Unauthorized") {
    res.status(401).json({ error: message });
  }

  static forbidden(res: any, message = "Forbidden") {
    res.status(403).json({ error: message });
  }

  static validationError(res: any, errors: any) {
    res.status(422).json({ error: "Validation failed", details: errors });
  }
}
