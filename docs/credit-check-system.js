/**
 * Credit Checking System for Cron Jobs and Workflow Execution
 *
 * This implementation ensures that scheduled workflow executions via cron jobs
 * and manual workflow runs only occur when sufficient credits are available,
 * preventing unnecessary failures and providing clear feedback to users.
 *
 * Key components:
 *
 * 1. Credit Check Functions (/lib/workflow/creditCheck.ts)
 *    - hasEnoughCredits: Basic check if a user has enough credits
 *    - checkWorkflowCredits: Advanced check for cron workflows with detailed output
 *    - checkAndReserveWorkflowCredits: Upfront check before running any phase
 *    - logWorkflowCreditFailure: Track workflow credit failures for monitoring
 *
 * 2. Workflow Eligibility Check (/lib/workflow/eligibility.ts)
 *    - Provides comprehensive workflow status check including credit availability
 *    - Can be used both by the cron system and UI components
 *
 * 3. Workflow Execution Process (/lib/workflow/executionWorkflow.ts)
 *    - Checks total credits required at the start of execution
 *    - Only begins execution if sufficient credits are available
 *    - Provides clear error messaging when execution is skipped due to credits
 *    - Still decrements credits per phase to maintain accurate usage tracking
 *
 * 4. Cron Route (/app/api/workflows/cron/route.ts)
 *    - Pre-checks credit availability before scheduling workflow runs
 *    - Updates workflow status when skipped due to insufficient credits
 *    - Logs credit failures for monitoring and analytics
 *    - Provides detailed reporting of run/skip events
 *
 * 5. Server Action (/actions/workflows/checkWorkflowRunEligibility.ts)
 *    - Allows frontend components to check workflow eligibility
 *
 * 6. UI Component (/app/(dashboard)/workflows/_components/WorkflowEligibilityStatus.tsx)
 *    - Visual indicator of workflow eligibility status
 *    - Can be integrated into workflow cards or editor
 *
 * Flow - Cron Jobs:
 * 1. Cron system finds workflows scheduled to run
 * 2. For each workflow, checks credit availability using checkWorkflowCredits
 * 3. Only executes workflows with sufficient credits
 * 4. Records skipped workflows with reason code
 * 5. Updates next run time for all workflows regardless of execution status
 *
 * Flow - Workflow Execution:
 * 1. When execution begins, check total credits required for the workflow
 * 2. If insufficient credits, mark execution as failed with clear reason
 * 3. If sufficient credits, proceed with execution of all phases
 * 4. Each phase still checks and decrements credits for accurate tracking
 * 5. Provides detailed logs about credit usage throughout workflow
 *
 * The system lets users know when their workflows cannot run due to credit limitations,
 * avoids generating error logs for predictable credit-related failures, and maintains
 * accurate credit usage tracking.
 */
