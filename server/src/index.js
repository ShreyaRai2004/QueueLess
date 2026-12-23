import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Server } from 'socket.io';
import { z } from 'zod';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' }
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

const sectors = [
  'banking',
  'healthcare',
  'government',
  'education',
  'business',
  'salon',
  'other'
];

const sectorPrefixes = {
  education: 'E',
  healthcare: 'H',
  banking: 'B',
  government: 'G',
  business: 'C',
  salon: 'S',
  other: 'O'
};

const sectorLabels = {
  banking: 'Banking & Finance',
  healthcare: 'Healthcare',
  government: 'Government & Passport',
  education: 'Education',
  business: 'Business & Customer Service',
  salon: 'Salon & Personal Services',
  other: 'Other Services'
};

/* ORGANIZATION */

const organizationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  sector: { type: String, enum: sectors, required: true },
  description: String,
  email: String,
  phone: String,
  address: String,

  status: {
    type: String,
    enum: ['pending', 'active', 'suspended'],
    default: 'active'
  },

  settings: {
    queueEnabled: { type: Boolean, default: true },
    queuePaused: { type: Boolean, default: false },
    appointmentEnabled: { type: Boolean, default: false },
    walkInEnabled: { type: Boolean, default: true },
    priorityEnabled: { type: Boolean, default: false },
    requiresCheckIn: { type: Boolean, default: false },
    tokenPrefix: { type: String, default: 'Q' }
  }
}, { timestamps: true });

organizationSchema.index({ sector: 1, status: 1 });

const Organization = mongoose.model('Organization', organizationSchema);

/* BRANCH */

const branchSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  name: String,
  code: String,
  address: String,
  phone: String,
  status: { type: String, default: 'active' },
  workingHours: {
    open: String,
    close: String
  }
}, { timestamps: true });

const Branch = mongoose.model('Branch', branchSchema);

/* SERVICE */

const serviceSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  name: { type: String, required: true },
  description: String,
  queueEnabled: { type: Boolean, default: true },
  appointmentEnabled: { type: Boolean, default: false },
  walkInEnabled: { type: Boolean, default: true },
  priorityEnabled: { type: Boolean, default: false },
  requiresCheckIn: { type: Boolean, default: false },
  tokenPrefix: { type: String, default: 'Q' },
  averageMinutes: { type: Number, default: 5 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const Service = mongoose.model('Service', serviceSchema);

/* APPOINTMENT */

const appointmentSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  customerName: String,
  scheduledAt: Date,
  status: {
    type: String,
    enum: ['booked', 'checkedIn', 'completed', 'cancelled', 'noShow'],
    default: 'booked'
  },
  notes: String
}, { timestamps: true });

const Appointment = mongoose.model('Appointment', appointmentSchema);

/* USER */

const userSchema = new mongoose.Schema({
  name: String,

  email: {
    type: String,
    unique: true,
    lowercase: true
  },

  passwordHash: String,

  role: {
    type: String,
    enum: [
      'student',
      'customer',
      'patient',
      'applicant',
      'staff',
      'admin',
      'orgAdmin',
      'branchManager',
      'agent',
      'superAdmin'
    ],
    default: 'customer'
  },

  sector: {
    type: String,
    enum: sectors,
    default: 'education'
  },

  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    index: true
  },

  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

/* TICKET */

const ticketSchema = new mongoose.Schema({
  token: { type: String, required: true },
  serviceDay: { type: String, required: true },

  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    index: true
  },

  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },

  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service'
  },

  priority: { type: Boolean, default: false },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  userName: String,
  service: String,

  status: {
    type: String,
    enum: ['waiting', 'called', 'completed', 'skipped', 'cancelled'],
    default: 'waiting'
  },

  createdAt: { type: Date, default: Date.now },
  calledAt: Date,
  completedAt: Date,
  durationMinutes: Number
}, { timestamps: true });

ticketSchema.index(
  {
    organizationId: 1,
    serviceId: 1,
    serviceDay: 1,
    token: 1
  },
  { unique: true }
);

const Ticket = mongoose.model('Ticket', ticketSchema);

/* DAILY COUNTER */

const counterSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },

  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    default: null
  },

  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },

  serviceDay: {
    type: String,
    required: true
  },

  name: String,

  paused: {
    type: Boolean,
    default: false
  },

  nextNumber: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

counterSchema.index(
  {
    organizationId: 1,
    serviceId: 1,
    serviceDay: 1
  },
  { unique: true }
);

const Counter = mongoose.model('Counter', counterSchema);

/* AUTHORIZATION */

const staffRoles = [
  'staff',
  'agent',
  'branchManager',
  'orgAdmin'
];

const customerRoles = [
  'student',
  'customer',
  'patient',
  'applicant'
];

const tenant = req => {
  if (staffRoles.includes(req.user.role)) {
    return req.user.organizationId
      ? { organizationId: req.user.organizationId }
      : { organizationId: null };
  }

  return req.user.organizationId
    ? { organizationId: req.user.organizationId }
    : {};
};

const auth = (roles = []) => async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Sign in required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(decoded.id)
      .select('-passwordHash');

    if (!req.user) {
      return res.status(401).json({
        message: 'Invalid session'
      });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied'
      });
    }

    next();
  } catch {
    res.status(401).json({
      message: 'Invalid or expired session'
    });
  }
};

/* DATE: INDIA DAILY RESET */

const getServiceDay = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const year = parts.find(p => p.type === 'year').value;
  const month = parts.find(p => p.type === 'month').value;
  const day = parts.find(p => p.type === 'day').value;

  return `${year}-${month}-${day}`;
};

/* QUEUE HELPERS */

const emitQueue = async organizationId => {
  if (!organizationId) return;

  io.to(String(organizationId)).emit('queue:update', {
    organizationId: String(organizationId),
    refresh: true
  });
};

const waitEstimate = async (ahead, organizationId) => {
  const recent = await Ticket.find({
    organizationId,
    status: 'completed',
    durationMinutes: { $gt: 0 }
  })
    .sort({ completedAt: -1 })
    .limit(20)
    .select('durationMinutes')
    .lean();

  const avg = recent.length
    ? recent.reduce((sum, ticket) => sum + ticket.durationMinutes, 0) / recent.length
    : 5;

  return Math.max(0, Math.round(avg * ahead));
};

/* HEALTH */

app.get('/api/health', (_, res) => {
  res.json({
    status: 'ok',
    service: 'QueueLess API',
    version: '2.0-multisector'
  });
});

/* SECTORS */

app.get('/api/sectors', (_, res) => {
  res.json(
    sectors.map(sector => ({
      sector,
      label: sectorLabels[sector]
    }))
  );
});

/* ORGANIZATIONS */

app.get('/api/organizations', async (req, res) => {
  const query = { status: 'active' };

  if (req.query.sector) {
    query.sector = req.query.sector;
  }

  res.json(
    await Organization.find(query)
      .select('name slug sector description address settings')
      .lean()
  );
});

app.post('/api/organizations', async (req, res) => {
  try {
    const data = z.object({
      name: z.string().min(2),
      slug: z.string().min(3).regex(/^[a-z0-9-]+$/),
      sector: z.enum(sectors),
      description: z.string().optional(),
      email: z.string().email().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
      appointmentEnabled: z.boolean().optional(),
      queueEnabled: z.boolean().optional(),
      walkInEnabled: z.boolean().optional(),
      tokenPrefix: z.string().max(4).optional()
    }).parse(req.body);

    const organization = await Organization.create({
      ...data,
      status: 'active',
      settings: {
        appointmentEnabled: data.appointmentEnabled ?? false,
        queueEnabled: data.queueEnabled ?? true,
        walkInEnabled: data.walkInEnabled ?? true,
        tokenPrefix:
          data.tokenPrefix ||
          sectorPrefixes[data.sector] ||
          'Q'
      }
    });

    res.status(201).json({
      organization
    });
  } catch (error) {
    res.status(400).json({
      message: error.code === '11000'
        ? 'Organization slug already exists'
        : error.message
    });
  }
});

/* BRANCHES */

app.get('/api/branches', auth(), async (req, res) => {
  res.json(
    await Branch.find(tenant(req)).lean()
  );
});

app.post(
  '/api/branches',
  auth(['admin', 'orgAdmin', 'superAdmin']),
  async (req, res) => {
    try {
      const data = z.object({
        name: z.string().min(2),
        code: z.string().min(2),
        address: z.string().optional(),
        phone: z.string().optional()
      }).parse(req.body);

      const branch = await Branch.create({
        ...data,
        organizationId: req.user.organizationId
      });

      res.status(201).json(branch);
    } catch (error) {
      res.status(400).json({
        message: error.message
      });
    }
  }
);

/* SERVICES */

app.get('/api/services', auth(), async (req, res) => {
  const query = { active: true };

  if (staffRoles.includes(req.user.role)) {
    if (!req.user.organizationId) {
      return res.status(403).json({
        message: 'Staff account is not assigned to an organization'
      });
    }

    query.organizationId = req.user.organizationId;
  } else if (req.query.organizationId) {
    query.organizationId = req.query.organizationId;
  } else if (req.user.organizationId) {
    query.organizationId = req.user.organizationId;
  }

  res.json(
    await Service.find(query).lean()
  );
});

app.post(
  '/api/services',
  auth(['admin', 'orgAdmin', 'branchManager', 'superAdmin']),
  async (req, res) => {
    try {
      const data = z.object({
        name: z.string().min(2),
        description: z.string().optional(),
        queueEnabled: z.boolean().optional(),
        appointmentEnabled: z.boolean().optional(),
        walkInEnabled: z.boolean().optional(),
        priorityEnabled: z.boolean().optional(),
        requiresCheckIn: z.boolean().optional(),
        tokenPrefix: z.string().max(4).optional(),
        averageMinutes: z.number().min(1).max(240).optional()
      }).parse(req.body);

      const service = await Service.create({
        ...data,
        organizationId: req.user.organizationId
      });

      res.status(201).json(service);
    } catch (error) {
      res.status(400).json({
        message: error.message
      });
    }
  }
);

/* APPOINTMENTS */

app.post(
  '/api/appointments',
  auth(customerRoles),
  async (req, res) => {
    try {
      const data = z.object({
        serviceId: z.string(),
        scheduledAt: z.string().datetime(),
        notes: z.string().optional()
      }).parse(req.body);

      const service = await Service.findOne({
        _id: data.serviceId,
        organizationId: req.user.organizationId,
        appointmentEnabled: true
      });

      if (!service) {
        return res.status(400).json({
          message: 'Appointments are not enabled for this service'
        });
      }

      if (new Date(data.scheduledAt) <= new Date()) {
        return res.status(400).json({
          message: 'Choose a future time'
        });
      }

      const appointment = await Appointment.create({
        ...data,
        scheduledAt: new Date(data.scheduledAt),
        organizationId: req.user.organizationId,
        userId: req.user._id,
        customerName: req.user.name
      });

      res.status(201).json(appointment);
    } catch (error) {
      res.status(400).json({
        message: error.message
      });
    }
  }
);

app.get('/api/appointments', auth(), async (req, res) => {
  const query = customerRoles.includes(req.user.role)
    ? { userId: req.user._id }
    : tenant(req);

  res.json(
    await Appointment.find(query)
      .sort({ scheduledAt: 1 })
      .lean()
  );
});

/* CUSTOMER REGISTER */

app.post('/api/auth/register', async (req, res) => {
  try {
    const data = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(8),
      sector: z.enum(sectors).optional(),
      organizationSlug: z.string().optional()
    }).parse(req.body);

    const email = data.email.toLowerCase();

    if (await User.findOne({ email })) {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    const organization = data.organizationSlug
      ? await Organization.findOne({
          slug: data.organizationSlug,
          status: 'active'
        })
      : await Organization.findOne({
          sector: data.sector || 'education',
          status: 'active'
        });

    if (!organization) {
      return res.status(404).json({
        message: 'No active organization for this sector. Create an organization first.'
      });
    }

    const role = {
      healthcare: 'patient',
      government: 'applicant',
      banking: 'customer'
    }[organization.sector] || 'customer';

    const user = await User.create({
      name: data.name,
      email,
      passwordHash: await bcrypt.hash(data.password, 10),
      role,
      sector: organization.sector,
      organizationId: organization._id
    });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        sector: user.sector,
        organizationId: user.organizationId
      }
    });
  } catch (error) {
    res.status(400).json({
      message: error.errors ? 'Invalid input' : error.message
    });
  }
});

/* LOGIN */

app.post('/api/auth/login', async (req, res) => {
  const data = z.object({
    email: z.string().email(),
    password: z.string().min(1),
    sector: z.enum(sectors).optional(),
    organizationSlug: z.string().optional()
  }).safeParse(req.body);

  if (!data.success) {
    return res.status(400).json({
      message: 'Enter a valid email and password'
    });
  }

  const email = data.data.email.toLowerCase();

  const user = await User.findOne({ email });

  if (
    !user ||
    !await bcrypt.compare(data.data.password, user.passwordHash)
  ) {
    return res.status(401).json({
      message: 'Incorrect email or password'
    });
  }

  if (data.data.sector && user.sector !== data.data.sector) {
    return res.status(403).json({
      message: 'This account belongs to another sector portal'
    });
  }

  if (staffRoles.includes(user.role)) {
    if (!user.sector || !user.organizationId) {
      return res.status(403).json({
        message: 'Staff account is not assigned to a sector and organization. Run the seed and restart the API.'
      });
    }

    const organization = await Organization.findById(
      user.organizationId
    ).select('sector status').lean();

    if (
      !organization ||
      organization.status !== 'active' ||
      organization.sector !== user.sector
    ) {
      return res.status(403).json({
        message: 'Staff sector and organization assignment is invalid'
      });
    }
  }

  if (data.data.organizationSlug) {
    const organization = await Organization.findOne({
      slug: data.data.organizationSlug
    });

    if (
      !organization ||
      String(organization._id) !== String(user.organizationId)
    ) {
      return res.status(403).json({
        message: 'Account does not belong to this organization'
      });
    }
  }

  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      sector: user.sector,
      organizationId: user.organizationId
    }
  });
});

/* CURRENT USER */

app.get('/api/me', auth(), (req, res) => {
  res.json({
    user: req.user
  });
});

/* QUEUE */

app.get('/api/queue', auth(), async (req, res) => {
  const query = {
    status: { $in: ['waiting', 'called'] },
    ...tenant(req)
  };

  const tickets = await Ticket.find(query)
    .sort({ createdAt: 1 })
    .lean();

  const organization = req.user.organizationId
    ? await Organization.findById(req.user.organizationId)
        .select('settings.queuePaused')
        .lean()
    : null;

  const mine = await Ticket.find({
    userId: req.user._id,
    ...tenant(req)
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const position = tickets.findIndex(
    ticket => String(ticket.userId) === String(req.user._id)
  );

  res.json({
    tickets,
    mine,
    position: position < 0 ? null : position + 1,
    waitMinutes: position < 0
      ? 0
      : await waitEstimate(position, req.user.organizationId),
    paused: organization?.settings?.queuePaused || false
  });
});

/* JOIN QUEUE */

app.post(
  '/api/queue/join',
  auth(customerRoles),
  async (req, res) => {
    const data = z.object({
      service: z.string().min(2),
      serviceId: z.string().optional(),
      branchId: z.string().optional(),
      priority: z.boolean().optional()
    }).safeParse(req.body);

    if (!data.success) {
      return res.status(400).json({
        message: 'Choose a valid service'
      });
    }

    const active = await Ticket.findOne({
      userId: req.user._id,
      status: { $in: ['waiting', 'called'] },
      ...tenant(req)
    });

    if (active) {
      return res.status(409).json({
        message: 'You already have an active token'
      });
    }

    const service = data.data.serviceId
      ? await Service.findOne({
          _id: data.data.serviceId,
          organizationId: req.user.organizationId
        })
      : await Service.findOne({
          name: data.data.service,
          organizationId: req.user.organizationId
        });

    if (!service) {
      return res.status(404).json({
        message: 'Selected service was not found'
      });
    }

    if (!service.queueEnabled) {
      return res.status(409).json({
        message: 'Queue tokens are disabled for this service'
      });
    }

    const organization = await Organization.findById(
      req.user.organizationId
    );

    if (!organization || organization.status !== 'active') {
      return res.status(403).json({
        message: 'Organization is unavailable'
      });
    }

    if (
      !organization.settings.queueEnabled ||
      organization.settings.queuePaused
    ) {
      return res.status(409).json({
        message: 'This sector queue is currently paused'
      });
    }

    const serviceDay = getServiceDay();

    const counter = await Counter.findOneAndUpdate(
      {
        organizationId: req.user.organizationId,
        serviceId: service._id,
        serviceDay
      },
      {
        $inc: { nextNumber: 1 },
        $setOnInsert: {
          name: service.name,
          paused: false
        }
      },
      {
        upsert: true,
        new: true
      }
    );

    const prefix = sectorPrefixes[req.user.sector] || 'Q';

    const token =
      `${prefix}${String(counter.nextNumber).padStart(3, '0')}`;

    const ticket = await Ticket.create({
      token,
      serviceDay,
      organizationId: req.user.organizationId,
      branchId: data.data.branchId || service.branchId,
      serviceId: service._id,
      priority: data.data.priority || false,
      userId: req.user._id,
      userName: req.user.name,
      service: service.name
    });

    await emitQueue(req.user.organizationId);

    res.status(201).json({
      ticket
    });
  }
);

/* CANCEL TOKEN */

app.post(
  '/api/queue/:id/cancel',
  auth(customerRoles),
  async (req, res) => {
    const ticket = await Ticket.findOne({
      _id: req.params.id,
      userId: req.user._id,
      status: 'waiting',
      ...tenant(req)
    });

    if (!ticket) {
      return res.status(404).json({
        message: 'Waiting token not found'
      });
    }

    ticket.status = 'cancelled';

    await ticket.save();

    await emitQueue(req.user.organizationId);

    res.json({
      ticket
    });
  }
);

/* QUEUE HISTORY */

app.get('/api/queue/history', auth(), async (req, res) => {
  const query = customerRoles.includes(req.user.role)
    ? { userId: req.user._id }
    : tenant(req);

  res.json(
    await Ticket.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()
  );
});

/* STAFF QUEUE ACTIONS */

app.post(
  '/api/staff/:action/:id?',
  auth([
    'staff',
    'admin',
    'orgAdmin',
    'branchManager',
    'agent',
    'superAdmin'
  ]),
  async (req, res) => {
    const { action } = req.params;

    if (
      staffRoles.includes(req.user.role) &&
      !req.user.organizationId
    ) {
      return res.status(403).json({
        message: 'Staff account is not assigned to an organization'
      });
    }

    if (
      staffRoles.includes(req.user.role) &&
      (!req.user.sector || !req.user.organizationId)
    ) {
      return res.status(403).json({
        message: 'Staff sector assignment is missing'
      });
    }

    const scope = tenant(req);

    if (action === 'pause' || action === 'resume') {
      if (!req.user.organizationId) {
        return res.status(403).json({
          message: 'Account is not assigned to an organization'
        });
      }

      const organization = await Organization.findOneAndUpdate(
        {
          _id: req.user.organizationId,
          sector: req.user.sector
        },
        {
          $set: {
            'settings.queuePaused': action === 'pause'
          }
        },
        {
          new: true
        }
      );

      if (!organization) {
        return res.status(403).json({
          message: 'Cannot control another sector queue'
        });
      }

      await emitQueue(req.user.organizationId);

      return res.json({
        paused: organization.settings.queuePaused
      });
    }

    let ticket;

    if (action === 'next') {
      ticket = await Ticket.findOneAndUpdate(
        {
          status: 'waiting',
          ...scope
        },
        {
          $set: {
            status: 'called',
            calledAt: new Date()
          }
        },
        {
          sort: { createdAt: 1 },
          new: true
        }
      );
    } else {
      ticket = await Ticket.findOne({
        _id: req.params.id,
        ...scope
      });
    }

    if (!ticket) {
      return res.status(404).json({
        message: 'No matching ticket'
      });
    }

    if (action === 'complete' && ticket.status === 'called') {
      ticket.status = 'completed';
      ticket.completedAt = new Date();

      ticket.durationMinutes = Math.max(
        1,
        Math.round(
          (ticket.completedAt - ticket.calledAt) / 60000
        )
      );

      await ticket.save();
    } else if (
      action === 'skip' &&
      ['waiting', 'called'].includes(ticket.status)
    ) {
      ticket.status = 'skipped';
      await ticket.save();
    } else if (action === 'recall' && ticket.status === 'called') {
      ticket.calledAt = new Date();
      await ticket.save();
    } else if (action !== 'next') {
      return res.status(409).json({
        message: 'Invalid action for current ticket state'
      });
    }

    await emitQueue(req.user.organizationId);

    // Notify the customer personally when their token is called.
    if (action === 'next' && ticket.userId) {
      io.to(`user:${String(ticket.userId)}`).emit('token:called', {
        token: ticket.token,
        service: ticket.service,
        message: `Your token ${ticket.token} has been called. Please proceed to the counter.`
      });
    }

    res.json({
      ticket
    });
  }
);

/* ADMIN OVERVIEW */

app.get(
  '/api/admin/overview',
  auth(['admin', 'orgAdmin', 'superAdmin']),
  async (req, res) => {
    const query = tenant(req);

    const [users, waiting, completed, counters] = await Promise.all([
      User.countDocuments(query),
      Ticket.countDocuments({
        status: 'waiting',
        ...query
      }),
      Ticket.countDocuments({
        status: 'completed',
        ...query
      }),
      Counter.find(query).lean()
    ]);

    res.json({
      users,
      waiting,
      completed,
      counters
    });
  }
);

/* SOCKET.IO - CUSTOMER NOTIFICATION AUTHENTICATION */

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const socketUser = await User.findById(decoded.id)
      .select('_id');

    if (!socketUser) {
      return next(new Error('Invalid user'));
    }

    socket.userId = String(socketUser._id);

    next();
  } catch {
    next(new Error('Invalid socket authentication'));
  }
});

io.on('connection', socket => {
  // Each customer joins their own private notification room.
  socket.join(`user:${socket.userId}`);

  socket.emit('connected', {
    message: 'QueueLess live connection ready'
  });
});

/* START SERVER + SEED ORGANIZATIONS */

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    const demos = [
      {
        sector: 'education',
        name: 'QueueLess Campus Service Center',
        slug: 'campus-demo',
        services: [
          'Certificate Office',
          'Accounts',
          'Student Support'
        ]
      },
      {
        sector: 'banking',
        name: 'QueueLess Demo Bank',
        slug: 'bank-demo',
        services: [
          'Cash Counter',
          'Account Services',
          'Loan Consultation'
        ]
      },
      {
        sector: 'healthcare',
        name: 'QueueLess Demo Hospital',
        slug: 'hospital-demo',
        services: [
          'OPD Registration',
          'Doctor Consultation',
          'Lab Services'
        ]
      },
      {
        sector: 'government',
        name: 'QueueLess Passport Service Center',
        slug: 'passport-demo',
        services: [
          'Document Verification',
          'Application Submission',
          'Biometrics'
        ]
      },
      {
        sector: 'business',
        name: 'QueueLess Customer Service',
        slug: 'business-demo',
        services: [
          'Customer Support',
          'Billing',
          'Returns & Exchange'
        ]
      },
      {
        sector: 'salon',
        name: 'QueueLess Salon',
        slug: 'salon-demo',
        services: [
          'Haircut',
          'Styling',
          'Beauty Services'
        ]
      },
      {
        sector: 'other',
        name: 'QueueLess General Services',
        slug: 'other-demo',
        services: [
          'General Enquiry',
          'Service Desk'
        ]
      }
    ];

    for (const demo of demos) {
      let organization = await Organization.findOne({
        slug: demo.slug
      });

      if (!organization) {
        organization = await Organization.create({
          name: demo.name,
          slug: demo.slug,
          sector: demo.sector,
          status: 'active',
          settings: {
            tokenPrefix: sectorPrefixes[demo.sector] || 'Q',
            queueEnabled: true,
            queuePaused: false,
            walkInEnabled: true,
            appointmentEnabled: [
              'healthcare',
              'salon'
            ].includes(demo.sector)
          }
        });
      } else {
        organization.sector = demo.sector;
        organization.status = 'active';

        organization.settings.tokenPrefix =
          sectorPrefixes[demo.sector] || 'Q';

        await organization.save();
      }

      for (const serviceName of demo.services) {
        await Service.updateOne(
          {
            organizationId: organization._id,
            name: serviceName
          },
          {
            $set: {
              tokenPrefix: sectorPrefixes[demo.sector] || 'Q'
            },
            $setOnInsert: {
              organizationId: organization._id,
              name: serviceName,
              queueEnabled: true,
              walkInEnabled: true,
              appointmentEnabled:
                organization.settings.appointmentEnabled
            }
          },
          {
            upsert: true
          }
        );
      }
    }

    /* ASSIGN STAFF TO THE CORRECT SECTOR ORGANIZATION */

    const staffAssignments = [
      {
        email: 'staff@queueless.local',
        sector: 'education',
        slug: 'campus-demo'
      },
      {
        email: 'doctor@queueless.local',
        sector: 'healthcare',
        slug: 'hospital-demo'
      },
      {
        email: 'bankstaff@queueless.local',
        sector: 'banking',
        slug: 'bank-demo'
      },
      {
        email: 'officer@queueless.local',
        sector: 'government',
        slug: 'passport-demo'
      },
      {
        email: 'businessstaff@queueless.local',
        sector: 'business',
        slug: 'business-demo'
      },
      {
        email: 'salonstaff@queueless.local',
        sector: 'salon',
        slug: 'salon-demo'
      }
    ];

    for (const assignment of staffAssignments) {
      const organization = await Organization.findOne({
        slug: assignment.slug,
        sector: assignment.sector
      });

      if (organization) {
        await User.updateOne(
          {
            email: assignment.email,
            role: 'staff'
          },
          {
            $set: {
              sector: assignment.sector,
              organizationId: organization._id
            }
          }
        );
      }
    }

    /* ASSIGN LEGACY CUSTOMER ACCOUNTS */

    const campus = await Organization.findOne({
      slug: 'campus-demo'
    });

    if (campus) {
      await User.updateMany(
        {
          role: {
            $in: customerRoles
          },
          organizationId: {
            $exists: false
          }
        },
        {
          $set: {
            organizationId: campus._id,
            sector: 'education'
          }
        }
      );
    }

    server.listen(process.env.PORT || 5000, () => {
      console.log(
        `QueueLess Multi-Sector API running on ${process.env.PORT || 5000}`
      );
    });
  })
  .catch(error => {
    console.error(error);
    process.exit(1);
  });