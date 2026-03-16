import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean up existing data in correct order (respecting foreign keys)
  await prisma.executionLog.deleteMany();
  await prisma.executionStep.deleteMany();
  await prisma.execution.deleteMany();
  await prisma.rule.deleteMany();
  await prisma.step.deleteMany();
  await prisma.workflow.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Existing data cleaned');

  // Create admin user
  const adminPassword = await hashPassword('Admin@123');
  const admin = await prisma.user.create({
    data: {
      name: 'Admin User',
      email: 'admin@flowforge.com',
      passwordHash: adminPassword,
      role: 'admin',
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create regular user
  const userPassword = await hashPassword('User@123');
  const user = await prisma.user.create({
    data: {
      name: 'Regular User',
      email: 'user@flowforge.com',
      passwordHash: userPassword,
      role: 'user',
    },
  });
  console.log('✅ Regular user created:', user.email);

  // ============================================================
  // WORKFLOW 1: Expense Approval
  // ============================================================
  const expenseWorkflow = await prisma.workflow.create({
    data: {
      name: 'Expense Approval',
      description: 'Multi-level expense approval workflow with routing based on amount, country, and priority. Amounts <= $100 auto-complete, amounts > $100 require manager approval, amounts > $1000 require CEO approval.',
      version: 1,
      isActive: true,
      triggerType: 'manual',
      inputSchema: [
        { name: 'amount', type: 'number', required: true, description: 'Expense amount in USD' },
        { name: 'country', type: 'string', required: true, allowed_values: ['US', 'IN', 'UK', 'DE'], description: 'Country code' },
        { name: 'priority', type: 'enum', required: true, allowed_values: ['Low', 'Medium', 'High'], description: 'Priority level' },
        { name: 'employeeEmail', type: 'string', required: true, description: 'Employee email address' },
        { name: 'description', type: 'string', required: false, description: 'Expense description' },
      ],
    },
  });
  console.log('✅ Workflow created:', expenseWorkflow.name);

  // Steps for Expense Approval workflow
  const submitExpenseStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'Submit Expense',
      stepType: 'task',
      order: 1,
      config: {
        auto_complete: true,
        instructions: 'Expense submitted by employee for approval',
      },
    },
  });

  const managerApprovalStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'Manager Approval',
      stepType: 'approval',
      order: 2,
      config: {
        instructions: 'Manager reviews and approves/rejects the expense report',
        approval_timeout_hours: 24,
      },
    },
  });

  const financeReviewStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'Finance Review',
      stepType: 'notification',
      order: 3,
      config: {
        notification_channel: 'email',
        notification_message: 'Expense requires finance team review',
      },
    },
  });

  const ceoApprovalStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'CEO Approval',
      stepType: 'approval',
      order: 4,
      config: {
        instructions: 'CEO approval required for high-value expenses over $1000',
        approval_timeout_hours: 48,
      },
    },
  });

  const autoRejectStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'Auto Reject',
      stepType: 'task',
      order: 5,
      config: {
        auto_complete: true,
        instructions: 'Expense automatically rejected - invalid priority or country',
      },
    },
  });

  const completedStep = await prisma.step.create({
    data: {
      workflowId: expenseWorkflow.id,
      name: 'Completed',
      stepType: 'task',
      order: 6,
      config: {
        auto_complete: true,
        instructions: 'Expense processing completed successfully',
      },
    },
  });

  // Set workflow start step
  await prisma.workflow.update({
    where: { id: expenseWorkflow.id },
    data: { startStepId: submitExpenseStep.id },
  });

  // Rules for Submit Expense step - routing based on amount and priority
  await prisma.rule.createMany({
    data: [
      // High priority US expenses go to finance
      {
        stepId: submitExpenseStep.id,
        condition: 'amount > 100 && country == "US" && priority == "High"',
        nextStepId: financeReviewStep.id,
        priority: 1,
      },
      // Low amount auto-completes
      {
        stepId: submitExpenseStep.id,
        condition: 'amount <= 100',
        nextStepId: completedStep.id,
        priority: 2,
      },
      // Low priority non-US goes to auto-reject (invalid)
      {
        stepId: submitExpenseStep.id,
        condition: 'priority == "Low" && country != "US"',
        nextStepId: autoRejectStep.id,
        priority: 3,
      },
      // Default: go to manager approval
      {
        stepId: submitExpenseStep.id,
        condition: 'DEFAULT',
        nextStepId: managerApprovalStep.id,
        priority: 4,
      },
    ],
  });

  // Rules for Finance Review step - high amounts need CEO
  await prisma.rule.createMany({
    data: [
      {
        stepId: financeReviewStep.id,
        condition: 'amount > 1000',
        nextStepId: ceoApprovalStep.id,
        priority: 1,
      },
      {
        stepId: financeReviewStep.id,
        condition: 'DEFAULT',
        nextStepId: completedStep.id,
        priority: 2,
      },
    ],
  });

  // Rules for CEO Approval step
  await prisma.rule.create({
    data: {
      stepId: ceoApprovalStep.id,
      condition: 'DEFAULT',
      nextStepId: completedStep.id,
      priority: 1,
    },
  });

  console.log('✅ Steps and rules created for Expense Approval');

  // ============================================================
  // WORKFLOW 2: Employee Onboarding
  // ============================================================
  const onboardingWorkflow = await prisma.workflow.create({
    data: {
      name: 'Employee Onboarding',
      description: 'Standard employee onboarding workflow with HR review, IT setup, equipment provisioning, and welcome notifications. Supports both office and remote employees.',
      version: 1,
      isActive: true,
      triggerType: 'manual',
      inputSchema: [
        { name: 'employeeName', type: 'string', required: true, description: 'Employee full name' },
        { name: 'email', type: 'string', required: true, description: 'Employee email address' },
        { name: 'department', type: 'string', required: true, description: 'Department name' },
        { name: 'equipmentNeeded', type: 'boolean', required: true, description: 'Whether equipment is needed' },
        { name: 'location', type: 'enum', required: true, allowed_values: ['Remote', 'Office'], description: 'Work location' },
        { name: 'startDate', type: 'string', required: true, description: 'Employee start date' },
      ],
    },
  });
  console.log('✅ Workflow created:', onboardingWorkflow.name);

  // Steps for Employee Onboarding workflow
  const hrReviewStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'HR Review',
      stepType: 'approval',
      order: 1,
      config: {
        instructions: 'HR reviews employee documentation and prepares onboarding checklist',
        approval_timeout_hours: 48,
      },
    },
  });

  const itSetupStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'IT Account Setup',
      stepType: 'task',
      order: 2,
      config: {
        auto_complete: true,
        instructions: 'IT team creates email, Slack, and system accounts',
      },
    },
  });

  const equipmentStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'Equipment Provisioning',
      stepType: 'task',
      order: 3,
      config: {
        auto_complete: true,
        instructions: 'Provision and ship equipment if needed',
      },
    },
  });

  const welcomeNotificationStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'Welcome Notification',
      stepType: 'notification',
      order: 4,
      config: {
        notification_channel: 'email',
        notification_message: 'Welcome email sent to new employee',
      },
    },
  });

  const managerNotificationStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'Manager Notification',
      stepType: 'notification',
      order: 5,
      config: {
        notification_channel: 'email',
        notification_message: 'Manager notified about new team member',
      },
    },
  });

  const doneStep = await prisma.step.create({
    data: {
      workflowId: onboardingWorkflow.id,
      name: 'Onboarding Complete',
      stepType: 'task',
      order: 6,
      config: {
        auto_complete: true,
        instructions: 'Employee onboarding process completed',
      },
    },
  });

  // Set workflow start step
  await prisma.workflow.update({
    where: { id: onboardingWorkflow.id },
    data: { startStepId: hrReviewStep.id },
  });

  // Rules for HR Review step
  await prisma.rule.create({
    data: {
      stepId: hrReviewStep.id,
      condition: 'DEFAULT',
      nextStepId: itSetupStep.id,
      priority: 1,
    },
  });

  // Rules for IT Setup - skip equipment if not needed
  await prisma.rule.createMany({
    data: [
      {
        stepId: itSetupStep.id,
        condition: 'equipmentNeeded == true',
        nextStepId: equipmentStep.id,
        priority: 1,
      },
      {
        stepId: itSetupStep.id,
        condition: 'DEFAULT',
        nextStepId: welcomeNotificationStep.id,
        priority: 2,
      },
    ],
  });

  // Rules for Equipment Provisioning
  await prisma.rule.create({
    data: {
      stepId: equipmentStep.id,
      condition: 'DEFAULT',
      nextStepId: welcomeNotificationStep.id,
      priority: 1,
    },
  });

  // Rules for Welcome Notification
  await prisma.rule.create({
    data: {
      stepId: welcomeNotificationStep.id,
      condition: 'DEFAULT',
      nextStepId: managerNotificationStep.id,
      priority: 1,
    },
  });

  // Rules for Manager Notification
  await prisma.rule.create({
    data: {
      stepId: managerNotificationStep.id,
      condition: 'DEFAULT',
      nextStepId: doneStep.id,
      priority: 1,
    },
  });

  console.log('✅ Steps and rules created for Employee Onboarding');

  // ============================================================
  // SAMPLE EXECUTIONS FOR TESTING
  // ============================================================
  
  // Execution 1: Small expense - should auto-complete
  const exec1 = await prisma.execution.create({
    data: {
      workflowId: expenseWorkflow.id,
      workflowVersion: 1,
      status: 'completed',
      data: {
        amount: 50,
        country: 'US',
        priority: 'Medium',
        employeeEmail: 'john.doe@company.com',
        description: 'Office supplies',
      },
      currentStepId: completedStep.id,
      triggeredBy: user.id,
      startedAt: new Date('2026-03-10T10:00:00Z'),
      endedAt: new Date('2026-03-10T10:00:05Z'),
    },
  });

  // Add logs for execution 1
  await prisma.executionLog.createMany({
    data: [
      {
        executionId: exec1.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'execution_started',
        message: 'Execution started for expense of $50',
        status: 'info',
      },
      {
        executionId: exec1.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'step_started',
        message: 'Starting step: Submit Expense',
        status: 'info',
      },
      {
        executionId: exec1.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'rule_evaluated',
        message: 'Rule evaluated: amount <= 100 → matched',
        status: 'info',
      },
      {
        executionId: exec1.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'step_completed',
        message: 'Task completed: Expense submitted',
        status: 'success',
      },
      {
        executionId: exec1.id,
        stepId: completedStep.id,
        stepName: 'Completed',
        eventType: 'step_started',
        message: 'Starting step: Completed',
        status: 'info',
      },
      {
        executionId: exec1.id,
        stepId: completedStep.id,
        stepName: 'Completed',
        eventType: 'execution_completed',
        message: 'Execution completed successfully',
        status: 'success',
      },
    ],
  });

  // Execution 2: Large expense - requires CEO approval
  const exec2 = await prisma.execution.create({
    data: {
      workflowId: expenseWorkflow.id,
      workflowVersion: 1,
      status: 'completed',
      data: {
        amount: 2500,
        country: 'US',
        priority: 'High',
        employeeEmail: 'jane.smith@company.com',
        description: 'Conference travel',
      },
      currentStepId: completedStep.id,
      triggeredBy: user.id,
      startedAt: new Date('2026-03-12T14:00:00Z'),
      endedAt: new Date('2026-03-12T14:00:30Z'),
    },
  });

  await prisma.executionLog.createMany({
    data: [
      {
        executionId: exec2.id,
        eventType: 'execution_started',
        message: 'Execution started for expense of $2500',
        status: 'info',
      },
      {
        executionId: exec2.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'step_completed',
        message: 'Task completed: Expense submitted',
        status: 'success',
      },
      {
        executionId: exec2.id,
        stepId: financeReviewStep.id,
        stepName: 'Finance Review',
        eventType: 'step_completed',
        message: 'Notification sent: Finance review required',
        status: 'success',
      },
      {
        executionId: exec2.id,
        stepId: ceoApprovalStep.id,
        stepName: 'CEO Approval',
        eventType: 'approval_approved',
        message: 'CEO approved the expense',
        status: 'success',
      },
      {
        executionId: exec2.id,
        eventType: 'execution_completed',
        message: 'Execution completed successfully',
        status: 'success',
      },
    ],
  });

  // Execution 3: Pending approval - in progress
  const exec3 = await prisma.execution.create({
    data: {
      workflowId: expenseWorkflow.id,
      workflowVersion: 1,
      status: 'waiting_approval',
      data: {
        amount: 500,
        country: 'UK',
        priority: 'Medium',
        employeeEmail: 'bob.wilson@company.com',
        description: 'Training materials',
      },
      currentStepId: managerApprovalStep.id,
      triggeredBy: admin.id,
      startedAt: new Date('2026-03-15T09:00:00Z'),
    },
  });

  await prisma.executionLog.createMany({
    data: [
      {
        executionId: exec3.id,
        eventType: 'execution_started',
        message: 'Execution started for expense of $500',
        status: 'info',
      },
      {
        executionId: exec3.id,
        stepId: submitExpenseStep.id,
        stepName: 'Submit Expense',
        eventType: 'step_completed',
        message: 'Task completed: Expense submitted',
        status: 'success',
      },
      {
        executionId: exec3.id,
        stepId: managerApprovalStep.id,
        stepName: 'Manager Approval',
        eventType: 'approval_waiting',
        message: 'Pending manager approval for $500 expense',
        status: 'warning',
      },
    ],
  });

  // Execution 4: Employee onboarding - completed
  const exec4 = await prisma.execution.create({
    data: {
      workflowId: onboardingWorkflow.id,
      workflowVersion: 1,
      status: 'completed',
      data: {
        employeeName: 'Alice Johnson',
        email: 'alice.johnson@company.com',
        department: 'Engineering',
        equipmentNeeded: true,
        location: 'Office',
        startDate: '2026-04-01',
      },
      currentStepId: doneStep.id,
      triggeredBy: admin.id,
      startedAt: new Date('2026-03-08T08:00:00Z'),
      endedAt: new Date('2026-03-08T08:15:00Z'),
    },
  });

  await prisma.executionLog.createMany({
    data: [
      {
        executionId: exec4.id,
        eventType: 'execution_started',
        message: 'Employee onboarding started for Alice Johnson',
        status: 'info',
      },
      {
        executionId: exec4.id,
        stepId: hrReviewStep.id,
        stepName: 'HR Review',
        eventType: 'approval_approved',
        message: 'HR approved onboarding request',
        status: 'success',
      },
      {
        executionId: exec4.id,
        stepId: itSetupStep.id,
        stepName: 'IT Account Setup',
        eventType: 'step_completed',
        message: 'IT accounts created successfully',
        status: 'success',
      },
      {
        executionId: exec4.id,
        stepId: equipmentStep.id,
        stepName: 'Equipment Provisioning',
        eventType: 'step_completed',
        message: 'Equipment provisioned for office work',
        status: 'success',
      },
      {
        executionId: exec4.id,
        stepId: welcomeNotificationStep.id,
        stepName: 'Welcome Notification',
        eventType: 'notification_sent',
        message: 'Welcome email sent to Alice Johnson',
        status: 'success',
      },
      {
        executionId: exec4.id,
        eventType: 'execution_completed',
        message: 'Employee onboarding completed successfully',
        status: 'success',
      },
    ],
  });

  console.log('✅ Sample executions created for testing');

  // ============================================================
  // SUMMARY
  // ============================================================
  console.log('\n🎉 Database seed completed successfully!');
  console.log('\n📋 Summary:');
  console.log('   - 2 users (admin, user)');
  console.log('   - 2 workflows (Expense Approval, Employee Onboarding)');
  console.log('   - 12 steps total');
  console.log('   - 14 rules total');
  console.log('   - 4 sample executions (2 completed, 1 waiting approval)');
  
  console.log('\n📧 Demo Credentials:');
  console.log('   Admin: admin@flowforge.com / Admin@123');
  console.log('   User:  user@flowforge.com / User@123');
  
  console.log('\n🧪 Test Scenarios:');
  console.log('   1. Expense $50 → Auto-completes (no approval needed)');
  console.log('   2. Expense $2500 → CEO approval required');
  console.log('   3. Expense $500 → Manager approval pending');
  console.log('   4. Onboarding → Full workflow with equipment');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
