// Shared application constants — avoid hardcoding these values in route handlers

module.exports = {
  // Pagination
  DEFAULT_PAGE_SIZE: parseInt(process.env.DEFAULT_PAGE_SIZE) || 25,
  MAX_PAGE_SIZE: parseInt(process.env.MAX_PAGE_SIZE) || 100,
  DEFAULT_LIST_LIMIT: parseInt(process.env.DEFAULT_LIST_LIMIT) || 50,
};
