const { test, expect } = require('@playwright/test');

async function loginAs(page, email, password) {
  await page.goto('/login');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
}

test.describe.serial('SPMS End-to-End Workflows', () => {
  test('1. Role-based route protection blocks unauthenticated and cross-role access', async ({
    page,
  }) => {
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    await loginAs(page, 'student1@spms.edu', 'Student@123');
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.goto('/company/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard$/);
  });

  test('2. Student login, profile update, and logout', async ({ page }) => {
    await loginAs(page, 'student1@spms.edu', 'Student@123');
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await expect(page.getByText('Student Dashboard')).toBeVisible();

    await page.click('a[href="/student/profile"]');
    await expect(page).toHaveURL(/\/student\/profile$/);

    await page.fill('input[name="address"]', 'Hostel Block B, Room 305, NIT Campus');
    await page.fill('input[name="cgpa"]', '8.7');
    await page.click('button[type="submit"]');

    await expect(page.getByText('Student profile updated successfully.')).toBeVisible();

    await page.reload();
    await expect(page.locator('input[name="address"]')).toHaveValue(
      'Hostel Block B, Room 305, NIT Campus'
    );

    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('3. Student placement drive browsing, eligible application, and duplicate prevention', async ({
    page,
  }) => {
    await loginAs(page, 'student1@spms.edu', 'Student@123');
    await page.click('a[href="/student/drives"]');
    await expect(page).toHaveURL(/\/student\/drives$/);

    // Draft drive must not be shown
    await expect(page.getByText('Platform Reliability Intern (Draft)')).toHaveCount(0);

    // Browse Associate Software Engineer drive
    const driveRow = page.locator('tr', { hasText: 'Associate Software Engineer' });
    await expect(driveRow).toBeVisible();
    await expect(driveRow.getByText('Eligible', { exact: true })).toBeVisible();

    await driveRow.locator('a:has-text("View Details")').click();
    await expect(page.getByText('Eligibility Assessment')).toBeVisible();

    await page.click('button:has-text("Apply for This Drive")');
    await expect(page.getByText('Application submitted successfully.')).toBeVisible();

    // Reload page -> duplicate apply button is replaced with existing application state
    await page.reload();
    await expect(page.getByText('Application already submitted')).toBeVisible();
    await expect(page.locator('button:has-text("Apply for This Drive")')).toHaveCount(0);

    // Also verify in My Applications
    await page.click('a[href="/student/applications"]');
    await expect(page.locator('tr', { hasText: 'Associate Software Engineer' })).toBeVisible();
  });

  test('4. Company drive creation, shortlisting, and interview scheduling', async ({ page }) => {
    await loginAs(page, 'hr@technova.com', 'Company@123');
    await expect(page).toHaveURL(/\/company\/dashboard$/);

    // Create a new placement drive
    await page.click('a[href="/company/drives/new"]');
    await expect(page).toHaveURL(/\/company\/drives\/new$/);

    await page.fill('input[name="jobTitle"]', 'Full Stack Trainee');
    await page.fill('input[name="jobLocation"]', 'Hyderabad');
    await page.fill('input[name="packageOrStipend"]', '8.5');
    await page.fill('input[name="minCgpa"]', '7.0');
    await page.fill('input[name="maxBacklogs"]', '0');
    await page.fill('input[name="applicationDeadline"]', '2027-07-15');
    await page.selectOption('select[name="driveStatus"]', 'Published');
    await page.fill('input[name="requiredSkills"]', 'React, Node.js, MongoDB');
    await page.fill(
      'textarea[name="jobDescription"]',
      'Full stack graduate engineering trainee role.'
    );

    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/company\/drives$/);
    await expect(page.getByText('Full Stack Trainee')).toBeVisible();

    // Shortlist Aarav Sharma on Associate Software Engineer
    const aseRow = page.locator('tr', { hasText: 'Associate Software Engineer' });
    await aseRow.locator('a:has-text("Applicants")').click();
    await expect(page).toHaveURL(/\/company\/applicants/);

    const aaravRow = page.locator('tr', { hasText: 'Aarav Sharma' });
    await expect(aaravRow).toBeVisible();
    await aaravRow.locator('button:has-text("Shortlisted")').click();
    await expect(page.getByText('Application status updated to Shortlisted.')).toBeVisible();

    // Schedule interview for Aarav Sharma
    await aaravRow.locator('button:has-text("Schedule Interview")').click();
    await page.fill('#interviewRound', 'Technical Panel Interview');
    await page.fill('#interviewDate', '2027-03-10');
    await page.fill('#interviewTime', '03:00 PM');
    await page.fill('#locationOrLink', 'https://meet.example.com/aarav-panel');
    await page.click('button:has-text("Confirm Schedule")');
    await expect(page.getByText('Interview scheduled successfully.')).toBeVisible();

    // Verify in Interview Management
    await page.click('a[href="/company/interviews"]');
    await expect(page.locator('tr', { hasText: 'Aarav Sharma' })).toBeVisible();
  });

  test('5. Admin dashboard access, student/company management, and placement reports', async ({
    page,
  }) => {
    await loginAs(page, 'admin@spms.edu', 'Admin@123');
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByText('Placement Officer Dashboard')).toBeVisible();

    await page.click('a[href="/admin/students"]');
    await expect(page.getByText('BT23CSE001')).toBeVisible();

    await page.click('a[href="/admin/companies"]');
    await expect(page.getByText('TechNova Solutions Pvt. Ltd.')).toBeVisible();

    await page.click('a[href="/admin/reports"]');
    await expect(page.getByText('Company-Wise Recruitment Summary')).toBeVisible();
    await expect(page.getByText('Placement Drive-Wise Application Count')).toBeVisible();
  });
});
