
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  passwordHash: String,
  role: String,
  sector: String
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

const ticketSchema = new mongoose.Schema({
  token: { type: String, unique: true },
  userId: mongoose.Schema.Types.ObjectId,
  userName: String,
  service: String,
  status: String,
  createdAt: Date,
  calledAt: Date,
  completedAt: Date,
  durationMinutes: Number
}, { timestamps: true });

const Ticket = mongoose.model('Ticket', ticketSchema);

const counterSchema = new mongoose.Schema({
  name: String,
  paused: Boolean,
  nextNumber: Number
});

const Counter = mongoose.model('Counter', counterSchema);

await mongoose.connect(process.env.MONGO_URI);

// Admin and student demo accounts
const demos = [
  {
    name: 'QueueLess Admin',
    email: 'admin@queueless.local',
    password: 'QueueLessAdmin123!',
    role: 'admin',
    sector: 'all'
  },
  {
    name: 'Demo Student',
    email: 'student@queueless.local',
    password: 'QueueLessStudent123!',
    role: 'student',
    sector: 'education'
  }
];

// Separate staff accounts for each sector
const staffAccounts = [
  {
    name: 'Education Staff',
    email: 'staff@queueless.local',
    password: 'QueueLessStaff123!',
    role: 'staff',
    sector: 'education'
  },
  {
    name: 'Healthcare Staff',
    email: 'doctor@queueless.local',
    password: 'HealthStaff123!',
    role: 'staff',
    sector: 'healthcare'
  },
  {
    name: 'Banking Staff',
    email: 'bankstaff@queueless.local',
    password: 'BankStaff123!',
    role: 'staff',
    sector: 'banking'
  },
  {
    name: 'Government Staff',
    email: 'officer@queueless.local',
    password: 'GovStaff123!',
    role: 'staff',
    sector: 'government'
  },
  {
    name: 'Business Staff',
    email: 'businessstaff@queueless.local',
    password: 'BizStaff123!',
    role: 'staff',
    sector: 'business'
  },
  {
    name: 'Salon Staff',
    email: 'salonstaff@queueless.local',
    password: 'SalonStaff123!',
    role: 'staff',
    sector: 'salon'
  }
];

const allUsers = [...demos, ...staffAccounts];

for (const user of allUsers) {
  const passwordHash = await bcrypt.hash(user.password, 10);

  await User.findOneAndUpdate(
    { email: user.email },
    {
      $set: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        sector: user.sector
      }
    },
    { upsert: true, new: true }
  );
}

await Counter.findOneAndUpdate(
  {},
  {
    $setOnInsert: {
      name: 'Main Counter',
      paused: false,
      nextNumber: 4
    }
  },
  { upsert: true }
);

const student = await User.findOne({
  email: 'student@queueless.local'
});

await Ticket.deleteMany({
  userId: student._id
});

await Ticket.create([
  {
    token: 'Q001',
    userId: student._id,
    userName: student.name,
    service: 'Certificate Office',
    status: 'waiting',
    createdAt: new Date(Date.now() - 12 * 60000)
  },
  {
    token: 'Q002',
    userId: student._id,
    userName: student.name,
    service: 'Accounts',
    status: 'called',
    createdAt: new Date(Date.now() - 8 * 60000),
    calledAt: new Date(Date.now() - 3 * 60000)
  }
]);

console.log('\nQueueLess demo credentials (local development only):');

for (const user of demos) {
  console.log(`${user.role.toUpperCase()}: ${user.email} / ${user.password}`);
}

console.log('\nQueueLess sector staff credentials:');

for (const user of staffAccounts) {
  console.log(`${user.sector.toUpperCase()}: ${user.email} / ${user.password}`);
}

await mongoose.disconnect();
