/** Returns the document or throws a clean 404. Usage: must(await Model.findById(id), res, 'Client') */
module.exports = (doc, res, label = 'Resource') => {
  if (!doc) {
    res.status(404);
    throw new Error(`${label} not found`);
  }
  return doc;
};
