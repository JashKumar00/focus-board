const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '', maxlength: 5000 },
  completed: { type: Boolean, default: false, required: true }
}, { timestamps: true, versionKey: false, strict: 'throw' });

const Task = mongoose.model('Task', schema);

module.exports = {
  create: data => Task.create(data),
  list: filter => Task.find(filter).sort({ createdAt: -1, _id: -1 }).lean(),
  update: (id, changes) => Task.findByIdAndUpdate(id, { $set: changes }, {
    returnDocument: 'after',
    runValidators: true
  }).lean(),
  remove: id => Task.findByIdAndDelete(id).lean()
};
