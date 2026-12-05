import mongoose from 'mongoose';

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const oldUsernames = [
    'coedean',
    'dean',
    'head-business',
    'head-education',
    'head-engineering'
  ];

  const result = await mongoose.connection.collection('users')
    .deleteMany({ username: { $in: oldUsernames } });

  console.log('Old accounts deleted:', result.deletedCount);

  const remaining = await mongoose.connection.collection('users')
    .find({}, { projection: { _id: 0, username: 1, role: 1 } })
    .toArray();

  console.log('Remaining accounts:');
  console.table(remaining);

} catch (error) {
  console.error('Operation failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
