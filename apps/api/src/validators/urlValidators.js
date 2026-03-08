const { z } = require("zod");

const createUrlSchema = z.object({
  longUrl: z.string().url("longUrl must be a valid absolute URL")
});

module.exports = {
  createUrlSchema
};