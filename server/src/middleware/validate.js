export default function validate(schema, source = 'body') {
  return function validateRequest(req, _res, next) {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(result.error);
    }

    req.validated = {
      ...req.validated,
      [source]: result.data,
    };
    return next();
  };
}
