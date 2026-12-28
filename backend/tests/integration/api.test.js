const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { connectDB, disconnectDB } = require('../../config/db');
const { createApp } = require('../../app');
const { seedDatabase } = require('../../seed');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/spms_test';

describe('SPMS API Integration Tests (Supertest)', () => {
  let app;
  let seeded;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    app = createApp({ useMemorySessionStore: true });
  });

  beforeEach(async () => {
    seeded = await seedDatabase({ reset: true });
  });

  after(async () => {
    await disconnectDB();
  });

  async function loginAgent(email, password) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login').send({ email, password });
    return { agent, res };
  }

  describe('Authentication & Session Control', () => {
    it('logs in successfully for valid student, company, and admin credentials', async () => {
      const s = await loginAgent('student1@spms.edu', 'Student@123');
      assert.equal(s.res.status, 200);
      assert.equal(s.res.body.user.role, 'student');
      assert.equal(s.res.body.user.passwordHash, undefined);

      const c = await loginAgent('hr@technova.com', 'Company@123');
      assert.equal(c.res.status, 200);
      assert.equal(c.res.body.user.role, 'company');

      const a = await loginAgent('admin@spms.edu', 'Admin@123');
      assert.equal(a.res.status, 200);
      assert.equal(a.res.body.user.role, 'admin');
    });

    it('rejects incorrect password, unknown email, and empty credentials', async () => {
      const wrongPass = await request(app)
        .post('/api/auth/login')
        .send({ email: 'student1@spms.edu', password: 'WrongPassword' });
      assert.equal(wrongPass.status, 401);

      const unknownEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'missing@spms.edu', password: 'Student@123' });
      assert.equal(unknownEmail.status, 401);

      const empty = await request(app).post('/api/auth/login').send({ email: '', password: '' });
      assert.equal(empty.status, 400);
    });

    it('blocks protected API access without login and after logout', async () => {
      const unauth = await request(app).get('/api/auth/me');
      assert.equal(unauth.status, 401);

      const { agent } = await loginAgent('student1@spms.edu', 'Student@123');
      const meBefore = await agent.get('/api/auth/me');
      assert.equal(meBefore.status, 200);

      const logoutRes = await agent.post('/api/auth/logout');
      assert.equal(logoutRes.status, 200);

      const meAfter = await agent.get('/api/auth/me');
      assert.equal(meAfter.status, 401);
    });
  });

  describe('Student Profile & Access Control', () => {
    it('allows student to view and update own profile with validation', async () => {
      const { agent } = await loginAgent('student1@spms.edu', 'Student@123');

      const getRes = await agent.get('/api/students/profile');
      assert.equal(getRes.status, 200);
      assert.equal(getRes.body.student.rollNumber, 'BT23CSE001');
      assert.equal(getRes.body.student.profileCompletion, 100);

      const validUpdate = await agent.put('/api/students/profile').send({
        fullName: 'Aarav Sharma',
        phone: '9876543219',
        address: 'Updated Hostel Address',
        collegeName: 'Institute of Engineering & Technology',
        course: 'B.Tech',
        branch: 'CSE',
        currentYear: 4,
        cgpa: 8.75,
        backlogCount: 0,
        graduationYear: 2027,
        skills: ['JavaScript', 'React', 'Node.js'],
      });
      assert.equal(validUpdate.status, 200);
      assert.equal(validUpdate.body.student.cgpa, 8.75);

      const invalidCgpa = await agent.put('/api/students/profile').send({
        fullName: 'Aarav Sharma',
        phone: '9876543219',
        address: 'Addr',
        collegeName: 'IET',
        course: 'B.Tech',
        branch: 'CSE',
        currentYear: 4,
        cgpa: 11.5,
        backlogCount: 0,
        graduationYear: 2027,
        skills: ['JS'],
      });
      assert.equal(invalidCgpa.status, 400);

      const invalidPhone = await agent.put('/api/students/profile').send({
        fullName: 'Aarav Sharma',
        phone: '123',
        address: 'Addr',
        collegeName: 'IET',
        course: 'B.Tech',
        branch: 'CSE',
        currentYear: 4,
        cgpa: 8.5,
        backlogCount: 0,
        graduationYear: 2027,
        skills: ['JS'],
      });
      assert.equal(invalidPhone.status, 400);
    });

    it('prevents a student from viewing or modifying another student profile', async () => {
      const { agent } = await loginAgent('student1@spms.edu', 'Student@123');
      const otherStudentId = seeded.students[1].student._id.toString();

      const viewOther = await agent.get(`/api/students/${otherStudentId}`);
      assert.equal(viewOther.status, 403);

      const editOther = await agent.put(`/api/students/${otherStudentId}`).send({
        fullName: 'Hacked',
      });
      assert.equal(editOther.status, 403);
    });
  });

  describe('Company Profile & Placement Drive Management', () => {
    it('allows company to view/update profile, create & edit own drive, and blocks cross-company edits', async () => {
      const { agent: comp1 } = await loginAgent('hr@technova.com', 'Company@123');
      const { agent: comp2 } = await loginAgent('talent@coregrid.com', 'Company@123');
      const { agent: student1 } = await loginAgent('student1@spms.edu', 'Student@123');

      const profileRes = await comp1.get('/api/companies/profile');
      assert.equal(profileRes.status, 200);

      const updateRes = await comp1.put('/api/companies/profile').send({
        companyName: 'TechNova Solutions Pvt. Ltd.',
        hrName: 'Rajeshwari Iyer',
        contactNumber: '9820112233',
        industry: 'IT Services',
        location: 'Bengaluru',
        website: 'https://technova.example.com',
        description: 'Updated description',
      });
      assert.equal(updateRes.status, 200);

      const createDriveRes = await comp1.post('/api/drives').send({
        jobTitle: 'Frontend Engineer',
        jobDescription: 'Build React interfaces',
        jobLocation: 'Bengaluru',
        jobType: 'Full-time',
        eligibleBranches: ['CSE', 'IT'],
        minCgpa: 7.0,
        maxBacklogs: 0,
        requiredSkills: ['React', 'CSS'],
        packageOrStipend: 10,
        applicationDeadline: '2027-06-30',
        driveStatus: 'Draft',
      });
      assert.equal(createDriveRes.status, 201);
      const newDriveId = createDriveRes.body.drive._id;

      const editOwnRes = await comp1.put(`/api/drives/${newDriveId}`).send({
        jobTitle: 'Frontend Engineer II',
        jobDescription: 'Build React interfaces',
        jobLocation: 'Bengaluru',
        jobType: 'Full-time',
        eligibleBranches: ['CSE', 'IT'],
        minCgpa: 7.0,
        maxBacklogs: 0,
        requiredSkills: ['React'],
        packageOrStipend: 11,
        applicationDeadline: '2027-06-30',
      });
      assert.equal(editOwnRes.status, 200);
      assert.equal(editOwnRes.body.drive.jobTitle, 'Frontend Engineer II');

      const editOtherRes = await comp2.put(`/api/drives/${newDriveId}`).send({
        jobTitle: 'Hijacked',
        jobDescription: 'Desc',
        jobLocation: 'Loc',
        jobType: 'Full-time',
        eligibleBranches: ['CSE'],
        minCgpa: 6,
        maxBacklogs: 0,
        packageOrStipend: 5,
        applicationDeadline: '2027-06-30',
      });
      assert.equal(editOtherRes.status, 403);

      const studentCreateRes = await student1.post('/api/drives').send({
        jobTitle: 'Fake Drive',
      });
      assert.equal(studentCreateRes.status, 403);
    });

    it('hides draft drives from students and publishes/closes drives properly', async () => {
      const { agent: student1 } = await loginAgent('student1@spms.edu', 'Student@123');
      const { agent: comp2 } = await loginAgent('talent@coregrid.com', 'Company@123');

      const draftDrive = seeded.drives[4]; // Draft drive
      const closedDrive = seeded.drives[3]; // Closed drive

      const listRes = await student1.get('/api/drives');
      assert.equal(listRes.status, 200);
      assert.ok(listRes.body.drives.every((d) => d.driveStatus === 'Published'));
      assert.ok(!listRes.body.drives.some((d) => d._id === draftDrive._id.toString()));

      const viewDraftRes = await student1.get(`/api/drives/${draftDrive._id}`);
      assert.equal(viewDraftRes.status, 403);

      const publishRes = await comp2
        .put(`/api/drives/${draftDrive._id}/status`)
        .send({ driveStatus: 'Published' });
      assert.equal(publishRes.status, 200);

      const listAfterPublish = await student1.get('/api/drives');
      assert.ok(listAfterPublish.body.drives.some((d) => d._id === draftDrive._id.toString()));

      const notifRes = await student1.get('/api/notifications');
      assert.ok(notifRes.body.notifications.some((n) => n.type === 'drive'));

      const applyClosed = await student1
        .post('/api/applications')
        .send({ driveId: closedDrive._id });
      assert.equal(applyClosed.status, 400);
    });
  });

  describe('Eligibility, Applications & Interviews Workflows', () => {
    it('evaluates eligibility accurately across all criteria', async () => {
      const driveA = seeded.drives[0]; // minCgpa 7.0, ALL, maxBacklogs 0
      const driveC = seeded.drives[2]; // minCgpa 8.0, CSE only, maxBacklogs 0
      const driveD = seeded.drives[3]; // Closed & expired

      // student1 (CSE, 8.6, 0 backlogs, complete) -> Eligible for A & C
      const { agent: s1 } = await loginAgent('student1@spms.edu', 'Student@123');
      const elig1 = await s1.get(`/api/drives/${driveC._id}/eligibility`);
      assert.equal(elig1.status, 200);
      assert.equal(elig1.body.eligible, true);

      // student5 (ME, 6.2) -> Ineligible for A (CGPA) and C (CGPA + branch)
      const { agent: s5 } = await loginAgent('student5@spms.edu', 'Student@123');
      const elig5 = await s5.get(`/api/drives/${driveA._id}/eligibility`);
      assert.equal(elig5.body.eligible, false);
      assert.ok(elig5.body.reasons.some((r) => r.includes('CGPA')));

      // student4 (ECE, 7.8) -> Ineligible for C (branch)
      const { agent: s4 } = await loginAgent('student4@spms.edu', 'Student@123');
      const elig4 = await s4.get(`/api/drives/${driveC._id}/eligibility`);
      assert.equal(elig4.body.eligible, false);
      assert.ok(elig4.body.reasons.some((r) => r.includes('branch')));

      // student7 (CSE, 6.8, 2 backlogs) -> Ineligible for A (backlogs & CGPA)
      const { agent: s7 } = await loginAgent('student7@spms.edu', 'Student@123');
      const elig7 = await s7.get(`/api/drives/${driveA._id}/eligibility`);
      assert.equal(elig7.body.eligible, false);
      assert.ok(elig7.body.reasons.some((r) => r.includes('backlogs')));

      // student8 (CSE, 8.4, incomplete profile) -> Ineligible
      const { agent: s8 } = await loginAgent('student8@spms.edu', 'Student@123');
      const elig8 = await s8.get(`/api/drives/${driveA._id}/eligibility`);
      assert.equal(elig8.body.eligible, false);
      assert.ok(elig8.body.reasons.some((r) => r.includes('incomplete')));

      // Expired/Closed drive D
      const eligExpired = await s1.get(`/api/drives/${driveD._id}/eligibility`);
      assert.equal(eligExpired.body.eligible, false);
      assert.ok(eligExpired.body.reasons.some((r) => r.includes('deadline')));
    });

    it('enforces application submission, duplicate prevention, withdrawal, and interview lifecycle', async () => {
      const { agent: s1 } = await loginAgent('student1@spms.edu', 'Student@123');
      const { agent: s5 } = await loginAgent('student5@spms.edu', 'Student@123');
      const { agent: comp1 } = await loginAgent('hr@technova.com', 'Company@123');
      const { agent: comp2 } = await loginAgent('talent@coregrid.com', 'Company@123');

      const driveA = seeded.drives[0]; // TechNova
      const draftDrive = seeded.drives[4];

      // Ineligible student cannot apply
      const ineligApply = await s5.post('/api/applications').send({ driveId: driveA._id });
      assert.equal(ineligApply.status, 400);

      // Cannot apply to draft drive
      const draftApply = await s1.post('/api/applications').send({ driveId: draftDrive._id });
      assert.equal(draftApply.status, 400);

      // Eligible student applies successfully
      const applyRes = await s1.post('/api/applications').send({ driveId: driveA._id });
      assert.equal(applyRes.status, 201);
      const appId = applyRes.body.application._id;

      // Duplicate application blocked (409)
      const dupRes = await s1.post('/api/applications').send({ driveId: driveA._id });
      assert.equal(dupRes.status, 409);

      // Student cannot update own application status
      const unauthStatus = await s1
        .put(`/api/applications/${appId}/status`)
        .send({ status: 'Selected' });
      assert.equal(unauthStatus.status, 403);

      // Cannot schedule interview before shortlisting
      const earlyInterview = await comp1.post('/api/interviews').send({
        applicationId: appId,
        interviewRound: 'Tech Round 1',
        interviewDate: '2027-02-01',
        interviewTime: '10:00 AM',
        interviewMode: 'Online',
        locationOrLink: 'https://meet.example.com/r1',
      });
      assert.equal(earlyInterview.status, 400);

      // Company shortlists applicant
      const shortlistRes = await comp1
        .put(`/api/applications/${appId}/status`)
        .send({ status: 'Shortlisted', remarks: 'Good profile' });
      assert.equal(shortlistRes.status, 200);

      // Company schedules interview
      const interviewRes = await comp1.post('/api/interviews').send({
        applicationId: appId,
        interviewRound: 'Tech Round 1',
        interviewDate: '2027-02-01',
        interviewTime: '10:00 AM',
        interviewMode: 'Online',
        locationOrLink: 'https://meet.example.com/r1',
      });
      assert.equal(interviewRes.status, 201);
      const interviewId = interviewRes.body.interview._id;

      // Unrelated company cannot modify interview
      const crossIntRes = await comp2
        .put(`/api/interviews/${interviewId}`)
        .send({ interviewStatus: 'Cancelled' });
      assert.equal(crossIntRes.status, 403);

      // Student sees interview in /api/interviews/my
      const myIntRes = await s1.get('/api/interviews/my');
      assert.equal(myIntRes.status, 200);
      assert.ok(myIntRes.body.interviews.some((i) => i._id === interviewId));

      // Company marks interview Passed & Application Selected
      const passIntRes = await comp1
        .put(`/api/interviews/${interviewId}`)
        .send({ interviewStatus: 'Passed', remarks: 'Strong problem solving' });
      assert.equal(passIntRes.status, 200);

      const selectRes = await comp1
        .put(`/api/applications/${appId}/status`)
        .send({ status: 'Selected' });
      assert.equal(selectRes.status, 200);

      // Cannot overwrite Selected application
      const overwriteRes = await comp1
        .put(`/api/applications/${appId}/status`)
        .send({ status: 'Rejected' });
      assert.equal(overwriteRes.status, 400);

      // Student receives notifications
      const myNotifs = await s1.get('/api/notifications');
      assert.ok(myNotifs.body.notifications.some((n) => n.type === 'result'));
    });

    it('allows student to withdraw an active application before selection', async () => {
      const { agent: s1 } = await loginAgent('student1@spms.edu', 'Student@123');
      const driveB = seeded.drives[1];

      const applyRes = await s1.post('/api/applications').send({ driveId: driveB._id });
      assert.equal(applyRes.status, 201);
      const appId = applyRes.body.application._id;

      const withdrawRes = await s1.put(`/api/applications/${appId}/withdraw`);
      assert.equal(withdrawRes.status, 200);
      assert.equal(withdrawRes.body.application.status, 'Withdrawn');
    });
  });

  describe('Admin Monitoring, Permissions & Reports', () => {
    it('allows admin to view all records, deactivate company, and generate reports; blocks students', async () => {
      const { agent: admin } = await loginAgent('admin@spms.edu', 'Admin@123');
      const { agent: student1 } = await loginAgent('student1@spms.edu', 'Student@123');

      const sStudents = await student1.get('/api/students');
      assert.equal(sStudents.status, 403);
      const sSummary = await student1.get('/api/reports/summary');
      assert.equal(sSummary.status, 403);

      const studentsRes = await admin.get('/api/students');
      assert.equal(studentsRes.status, 200);
      assert.equal(studentsRes.body.students.length, 8);

      const companiesRes = await admin.get('/api/companies');
      assert.equal(companiesRes.status, 200);
      assert.equal(companiesRes.body.companies.length, 2);

      // Deactivate company 2 and verify login is blocked
      const comp2Id = seeded.companies[1].company._id.toString();
      const deactRes = await admin
        .put(`/api/companies/${comp2Id}/status`)
        .send({ accountStatus: 'Inactive' });
      assert.equal(deactRes.status, 200);

      const comp2Login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'talent@coregrid.com', password: 'Company@123' });
      assert.equal(comp2Login.status, 403);

      // Reports endpoints
      const summaryRes = await admin.get('/api/reports/summary');
      assert.equal(summaryRes.status, 200);
      assert.equal(summaryRes.body.summary.totalStudents, 8);
      assert.equal(summaryRes.body.summary.totalCompanies, 2);

      const placementsRes = await admin.get('/api/reports/placements');
      assert.equal(placementsRes.status, 200);
      assert.ok(Array.isArray(placementsRes.body.driveWise));

      const companyWiseRes = await admin.get('/api/reports/company-wise');
      assert.equal(companyWiseRes.status, 200);
      assert.equal(companyWiseRes.body.companyWise.length, 2);
    });
  });
});
