require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');

const dns = require("dns");

// Use stable public DNS servers (Google + Cloudflare)
dns.setDefaultResultOrder("ipv4first");
dns.setServers(["8.8.8.8", "1.1.1.1"]);


const seed = async () => {
  try {
    console.log(process.env.MONGODB_URI);
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Drop existing data
    await User.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'admin123',
      role: 'admin',
      avatar: '',
    });

    // Create member users
    const member1 = await User.create({
      name: 'Alice Johnson',
      email: 'member1@test.com',
      password: 'member123',
      role: 'member',
      avatar: '',
    });

    const member2 = await User.create({
      name: 'Bob Smith',
      email: 'member2@test.com',
      password: 'member123',
      role: 'member',
      avatar: '',
    });

    console.log('👤 Created 3 users (1 admin, 2 members)');

    // Create Project 1
    const project1 = await Project.create({
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design and improved UX.',
      owner: admin._id,
      members: [admin._id, member1._id, member2._id],
      status: 'active',
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    });

    // Create Project 2
    const project2 = await Project.create({
      name: 'Mobile App Development',
      description: 'Build a cross-platform mobile app for iOS and Android using React Native.',
      owner: admin._id,
      members: [admin._id, member1._id],
      status: 'active',
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
    });

    console.log('📁 Created 2 projects');

    // Tasks for Project 1 — all statuses
    await Task.create([
      {
        title: 'Design wireframes for homepage',
        description: 'Create low and high fidelity wireframes for the new homepage layout.',
        project: project1._id,
        assignedTo: member1._id,
        createdBy: admin._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Implement responsive navigation',
        description: 'Build the sticky navigation bar with mobile hamburger menu support.',
        project: project1._id,
        assignedTo: member2._id,
        createdBy: admin._id,
        status: 'in-progress',
        priority: 'high',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Write content for About page',
        description: 'Draft and finalize copy for the About Us section.',
        project: project1._id,
        assignedTo: member1._id,
        createdBy: admin._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'SEO audit and metadata setup',
        description: 'Review all pages for SEO, add meta tags, and set up sitemap.',
        project: project1._id,
        assignedTo: member2._id,
        createdBy: admin._id,
        status: 'todo',
        priority: 'low',
        dueDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
      },
    ]);

    // Tasks for Project 2 — all statuses
    await Task.create([
      {
        title: 'Set up React Native project',
        description: 'Initialize the React Native project with Expo and configure navigation.',
        project: project2._id,
        assignedTo: member1._id,
        createdBy: admin._id,
        status: 'done',
        priority: 'high',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Design authentication screens',
        description: 'Create Login, Signup, and Forgot Password screens with form validation.',
        project: project2._id,
        assignedTo: member1._id,
        createdBy: admin._id,
        status: 'in-progress',
        priority: 'high',
        dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Integrate push notifications',
        description: 'Set up Firebase Cloud Messaging for push notification support.',
        project: project2._id,
        assignedTo: null,
        createdBy: admin._id,
        status: 'todo',
        priority: 'medium',
        dueDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Write unit tests for API layer',
        description: 'Cover all API service functions with Jest unit tests.',
        project: project2._id,
        assignedTo: null,
        createdBy: admin._id,
        status: 'todo',
        priority: 'low',
        dueDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
      },
    ]);

    console.log('✅ Created 8 tasks across 2 projects');
    console.log('\n🎉 Seed complete!\n');
    console.log('  Admin:   admin@test.com   / admin123');
    console.log('  Member1: member1@test.com / member123');
    console.log('  Member2: member2@test.com / member123\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seed();
