require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { hashPassword } = require('./utils/authHelpers');
const User = require('./models/User');
const Student = require('./models/Student');
const Company = require('./models/Company');
const PlacementDrive = require('./models/PlacementDrive');
const Application = require('./models/Application');
const Interview = require('./models/Interview');
const Notification = require('./models/Notification');

async function upsertUser({ email, password, role, name, isActive = true }) {
  const passwordHash = await hashPassword(password);
  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    {
      $setOnInsert: {
        email: email.toLowerCase(),
      },
      $set: {
        passwordHash,
        role,
        name,
        isActive,
      },
    },
    { upsert: true, new: true }
  );
}

async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      Notification.deleteMany({}),
      Interview.deleteMany({}),
      Application.deleteMany({}),
      PlacementDrive.deleteMany({}),
      Student.deleteMany({}),
      Company.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // 1. Admin User
  const adminUser = await upsertUser({
    email: 'admin@spms.edu',
    password: 'Admin@123',
    role: 'admin',
    name: 'Dr. Meera Deshmukh (Placement Officer)',
    isActive: true,
  });

  // 2. Company Users & Profiles
  const companyData = [
    {
      email: 'hr@technova.com',
      password: 'Company@123',
      companyName: 'TechNova Solutions Pvt. Ltd.',
      hrName: 'Rajeshwari Iyer',
      contactNumber: '9820112233',
      industry: 'Information Technology & Software',
      description:
        'Enterprise software engineering firm building cloud-native web platforms and developer tools.',
      website: 'https://technova.example.com',
      location: 'Bengaluru, Karnataka',
      accountStatus: 'Active',
    },
    {
      email: 'talent@coregrid.com',
      password: 'Company@123',
      companyName: 'CoreGrid Systems India',
      hrName: 'Siddharth Kulkarni',
      contactNumber: '9811445566',
      industry: 'FinTech & Cloud Infrastructure',
      description:
        'Distributed payment systems and high-reliability financial infrastructure company.',
      website: 'https://coregrid.example.com',
      location: 'Pune, Maharashtra',
      accountStatus: 'Active',
    },
  ];

  const companies = [];
  for (const c of companyData) {
    const user = await upsertUser({
      email: c.email,
      password: c.password,
      role: 'company',
      name: c.companyName,
      isActive: c.accountStatus === 'Active',
    });

    const company = await Company.findOneAndUpdate(
      { companyEmail: c.email },
      {
        $set: {
          userId: user._id,
          companyName: c.companyName,
          companyEmail: c.email,
          hrName: c.hrName,
          contactNumber: c.contactNumber,
          industry: c.industry,
          description: c.description,
          website: c.website,
          location: c.location,
          accountStatus: c.accountStatus,
        },
      },
      { upsert: true, new: true }
    );
    companies.push({ user, company });
  }

  // 3. Student Users & Profiles (8 students with varied CGPA, branches, backlogs, completion)
  const studentData = [
    {
      email: 'student1@spms.edu',
      password: 'Student@123',
      fullName: 'Aarav Sharma',
      phone: '9876543201',
      address: 'Hostel Block A, Room 204, NIT Campus',
      rollNumber: 'BT23CSE001',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'CSE',
      currentYear: 4,
      cgpa: 8.6,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Data Structures'],
    },
    {
      email: 'student2@spms.edu',
      password: 'Student@123',
      fullName: 'Priya Nair',
      phone: '9876543202',
      address: '42 Green Park Avenue, Pune',
      rollNumber: 'BT23CSE002',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'CSE',
      currentYear: 4,
      cgpa: 7.4,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['Java', 'Spring Boot', 'SQL', 'HTML', 'CSS'],
    },
    {
      email: 'student3@spms.edu',
      password: 'Student@123',
      fullName: 'Rohan Verma',
      phone: '9876543203',
      address: '15 Civil Lines, Nagpur',
      rollNumber: 'BT23IT003',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'IT',
      currentYear: 4,
      cgpa: 7.1,
      backlogCount: 1,
      graduationYear: 2027,
      skills: ['Python', 'Express', 'REST APIs', 'Git'],
    },
    {
      email: 'student4@spms.edu',
      password: 'Student@123',
      fullName: 'Sneha Kulkarni',
      phone: '9876543204',
      address: '88 Kothrud Road, Pune',
      rollNumber: 'BT23ECE004',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'ECE',
      currentYear: 4,
      cgpa: 7.8,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['C++', 'Embedded Systems', 'Python', 'SQL'],
    },
    {
      email: 'student5@spms.edu',
      password: 'Student@123',
      fullName: 'Kabir Mehta',
      phone: '9876543205',
      address: '21 Model Town, Jaipur',
      rollNumber: 'BT23ME005',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'ME',
      currentYear: 4,
      cgpa: 6.2,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['AutoCAD', 'SolidWorks', 'Python'],
    },
    {
      email: 'student6@spms.edu',
      password: 'Student@123',
      fullName: 'Ananya Joshi',
      phone: '9876543206',
      address: '9 Shivaji Nagar, Pune',
      rollNumber: 'BT23IT006',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'IT',
      currentYear: 4,
      cgpa: 8.1,
      backlogCount: 0,
      graduationYear: 2027,
      skills: ['React', 'JavaScript', 'PostgreSQL', 'Docker'],
    },
    {
      email: 'student7@spms.edu',
      password: 'Student@123',
      fullName: 'Vikram Singh',
      phone: '9876543207',
      address: 'Hostel Block C, Room 112',
      rollNumber: 'BT23CSE007',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'CSE',
      currentYear: 4,
      cgpa: 6.8,
      backlogCount: 2,
      graduationYear: 2027,
      skills: ['C', 'Java', 'DBMS'],
    },
    {
      email: 'student8@spms.edu',
      password: 'Student@123',
      fullName: 'Diya Patel',
      phone: '', // Incomplete profile for eligibility testing
      address: '',
      rollNumber: 'BT23CSE008',
      collegeName: 'Institute of Engineering & Technology',
      course: 'B.Tech',
      branch: 'CSE',
      currentYear: 4,
      cgpa: 8.4,
      backlogCount: 0,
      graduationYear: 2027,
      skills: [],
    },
  ];

  const students = [];
  for (const s of studentData) {
    const user = await upsertUser({
      email: s.email,
      password: s.password,
      role: 'student',
      name: s.fullName,
      isActive: true,
    });

    const student = await Student.findOneAndUpdate(
      { rollNumber: s.rollNumber },
      {
        $set: {
          userId: user._id,
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          address: s.address,
          rollNumber: s.rollNumber,
          collegeName: s.collegeName,
          course: s.course,
          branch: s.branch,
          currentYear: s.currentYear,
          cgpa: s.cgpa,
          backlogCount: s.backlogCount,
          graduationYear: s.graduationYear,
          skills: s.skills,
        },
      },
      { upsert: true, new: true }
    );
    students.push({ user, student });
  }

  // 4. Placement Drives (5 drives: 3 active Published, 1 Closed/Expired, 1 Draft)
  const futureDate1 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const futureDate2 = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
  const futureDate3 = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

  const driveSpecs = [
    {
      jobTitle: 'Associate Software Engineer',
      company: companies[0],
      jobDescription:
        'Full-stack web application development using React, Node.js, and MongoDB in agile product teams.',
      jobLocation: 'Bengaluru',
      jobType: 'Full-time',
      eligibleBranches: ['ALL'],
      minCgpa: 7.0,
      maxBacklogs: 0,
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'SQL'],
      packageOrStipend: 9.5,
      applicationDeadline: futureDate1,
      driveStatus: 'Published',
    },
    {
      jobTitle: 'Backend Developer Intern',
      company: companies[0],
      jobDescription:
        '6-month engineering internship building REST APIs, database schemas, and automated test suites.',
      jobLocation: 'Bengaluru / Hybrid',
      jobType: 'Internship',
      eligibleBranches: ['CSE', 'IT'],
      minCgpa: 6.5,
      maxBacklogs: 1,
      requiredSkills: ['Node.js', 'Python', 'REST APIs'],
      packageOrStipend: 35000,
      applicationDeadline: futureDate2,
      driveStatus: 'Published',
    },
    {
      jobTitle: 'Cloud Systems Engineer',
      company: companies[1],
      jobDescription:
        'Design and maintain high-availability distributed financial services and payment pipelines.',
      jobLocation: 'Pune',
      jobType: 'Full-time',
      eligibleBranches: ['CSE'],
      minCgpa: 8.0,
      maxBacklogs: 0,
      requiredSkills: ['Java', 'Distributed Systems', 'Linux', 'DBMS'],
      packageOrStipend: 14.0,
      applicationDeadline: futureDate3,
      driveStatus: 'Published',
    },
    {
      jobTitle: 'QA Automation Analyst (Closed)',
      company: companies[1],
      jobDescription:
        'Automated API and UI regression testing for enterprise financial dashboards.',
      jobLocation: 'Pune',
      jobType: 'Full-time',
      eligibleBranches: ['ALL'],
      minCgpa: 6.0,
      maxBacklogs: 1,
      requiredSkills: ['Playwright', 'JavaScript', 'Testing'],
      packageOrStipend: 6.5,
      applicationDeadline: pastDate,
      driveStatus: 'Closed',
    },
    {
      jobTitle: 'Platform Reliability Intern (Draft)',
      company: companies[1],
      jobDescription:
        'Draft internship drive for internal placement cell review before publishing to students.',
      jobLocation: 'Pune',
      jobType: 'Internship',
      eligibleBranches: ['CSE', 'IT', 'ECE'],
      minCgpa: 7.5,
      maxBacklogs: 0,
      requiredSkills: ['Linux', 'Python', 'Monitoring'],
      packageOrStipend: 40000,
      applicationDeadline: futureDate2,
      driveStatus: 'Draft',
    },
  ];

  const drives = [];
  for (const d of driveSpecs) {
    const drive = await PlacementDrive.findOneAndUpdate(
      { companyId: d.company.company._id, jobTitle: d.jobTitle },
      {
        $set: {
          jobTitle: d.jobTitle,
          companyId: d.company.company._id,
          jobDescription: d.jobDescription,
          jobLocation: d.jobLocation,
          jobType: d.jobType,
          eligibleBranches: d.eligibleBranches,
          minCgpa: d.minCgpa,
          maxBacklogs: d.maxBacklogs,
          requiredSkills: d.requiredSkills,
          packageOrStipend: d.packageOrStipend,
          applicationDeadline: d.applicationDeadline,
          driveStatus: d.driveStatus,
          createdBy: d.company.user._id,
        },
      },
      { upsert: true, new: true }
    );
    drives.push(drive);
  }

  // 5. Sample Applications (leaving student1 free to apply to Drives A, B, C)
  const applicationSpecs = [
    {
      student: students[1], // Priya (CSE, 7.4)
      drive: drives[0], // Drive A
      status: 'Shortlisted',
      remarks: 'Strong Java and SQL fundamentals.',
    },
    {
      student: students[5], // Ananya (IT, 8.1)
      drive: drives[0], // Drive A
      status: 'Selected',
      remarks: 'Cleared both technical and HR rounds.',
    },
    {
      student: students[3], // Sneha (ECE, 7.8)
      drive: drives[0], // Drive A
      status: 'Applied',
      remarks: '',
    },
    {
      student: students[2], // Rohan (IT, 7.1, 1 backlog)
      drive: drives[1], // Drive B
      status: 'Under Review',
      remarks: 'Shortlisting in progress.',
    },
    {
      student: students[1], // Priya
      drive: drives[1], // Drive B
      status: 'Rejected',
      remarks: 'Position filled by another candidate.',
    },
  ];

  const applications = [];
  for (const appSpec of applicationSpecs) {
    const app = await Application.findOneAndUpdate(
      {
        studentId: appSpec.student.student._id,
        driveId: appSpec.drive._id,
      },
      {
        $set: {
          studentId: appSpec.student.student._id,
          driveId: appSpec.drive._id,
          companyId: appSpec.drive.companyId,
          status: appSpec.status,
          remarks: appSpec.remarks,
        },
        $setOnInsert: {
          applicationDate: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    applications.push(app);
  }

  // 6. Sample Interviews
  const interviewDateFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const interviewDatePast = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  await Interview.findOneAndUpdate(
    { applicationId: applications[0]._id, interviewRound: 'Technical Round 1' },
    {
      $set: {
        applicationId: applications[0]._id,
        studentId: students[1].student._id,
        driveId: drives[0]._id,
        companyId: drives[0].companyId,
        interviewRound: 'Technical Round 1',
        interviewDate: interviewDateFuture,
        interviewTime: '11:00 AM',
        interviewMode: 'Online',
        locationOrLink: 'https://meet.example.com/technova-round1',
        interviewStatus: 'Scheduled',
        remarks: 'Please keep your project repository ready.',
      },
    },
    { upsert: true, new: true }
  );

  await Interview.findOneAndUpdate(
    { applicationId: applications[1]._id, interviewRound: 'Final HR & Technical Round' },
    {
      $set: {
        applicationId: applications[1]._id,
        studentId: students[5].student._id,
        driveId: drives[0]._id,
        companyId: drives[0].companyId,
        interviewRound: 'Final HR & Technical Round',
        interviewDate: interviewDatePast,
        interviewTime: '02:30 PM',
        interviewMode: 'Offline',
        locationOrLink: 'Placement Cell Seminar Hall 2',
        interviewStatus: 'Passed',
        remarks: 'Selected for Associate Software Engineer role.',
      },
    },
    { upsert: true, new: true }
  );

  // 7. Initial Notifications (only insert if user has none so reruns don't duplicate)
  const existingNotifCount = await Notification.countDocuments();
  if (existingNotifCount === 0) {
    await Notification.insertMany([
      {
        userId: students[0].user._id,
        title: 'Welcome to SPMS',
        message: 'Check out the latest published placement drives and verify your eligibility.',
        type: 'system',
        isRead: false,
      },
      {
        userId: students[1].user._id,
        title: 'Interview Scheduled',
        message:
          'TechNova Solutions scheduled Technical Round 1 for Associate Software Engineer at 11:00 AM (Online).',
        type: 'interview',
        isRead: false,
      },
      {
        userId: students[5].user._id,
        title: 'Final Selection Result Published',
        message:
          "Congratulations! Your application for Associate Software Engineer has been updated to 'Selected'.",
        type: 'result',
        isRead: false,
      },
    ]);
  }

  return {
    adminUser,
    companies,
    students,
    drives,
    applications,
  };
}

if (require.main === module) {
  const shouldReset = process.argv.includes('--reset');
  connectDB(process.env.MONGO_URI)
    .then(() => seedDatabase({ reset: shouldReset }))
    .then((result) => {
      console.log('SPMS database seeded successfully:');
      console.log(`- Admin: ${result.adminUser.email}`);
      console.log(`- Companies: ${result.companies.length}`);
      console.log(`- Students: ${result.students.length}`);
      console.log(`- Drives: ${result.drives.length}`);
      console.log(`- Applications: ${result.applications.length}`);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
