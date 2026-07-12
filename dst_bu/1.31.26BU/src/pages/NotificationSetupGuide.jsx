import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Bell, CheckCircle, Settings } from "lucide-react";

export default function NotificationSetupGuide() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <Bell className="w-8 h-8" />
            <h1 className="text-2xl font-bold">Notification System Setup</h1>
          </div>
          <p className="text-blue-100">
            Configure push notifications for reminders and scheduled jobs
          </p>
        </div>

        {/* Current Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-600" />
              Current Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">Data Structure Ready</p>
                <p className="text-sm text-gray-600">
                  The ScheduleEntry table includes all necessary fields for notification tracking:
                </p>
                <ul className="text-sm text-gray-600 mt-2 ml-4 list-disc space-y-1">
                  <li><code className="bg-gray-100 px-1 rounded">alarm_enabled</code> (Boolean, default: true)</li>
                  <li><code className="bg-gray-100 px-1 rounded">alarm_offset_mins</code> (Number, default: 30)</li>
                  <li><code className="bg-gray-100 px-1 rounded">alarm_sent</code> (Boolean, prevents duplicates)</li>
                  <li><code className="bg-gray-100 px-1 rounded">scheduled_time</code> (Date/Time for trigger calculation)</li>
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-orange-600 mt-1 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">Backend Required</p>
                <p className="text-sm text-gray-600">
                  Push notifications require backend functions to be enabled through the base44 dashboard.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Setup Instructions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" />
              Setup Instructions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Badge className="bg-blue-600 text-white mb-3">Step 1</Badge>
              <h3 className="font-semibold text-gray-900 mb-2">Enable Backend Functions</h3>
              <ol className="text-sm text-gray-600 space-y-2 ml-4 list-decimal">
                <li>Go to your base44 Dashboard</li>
                <li>Navigate to <strong>Settings → Backend Functions</strong></li>
                <li>Enable "Scheduled Tasks" or "Cron Jobs"</li>
              </ol>
            </div>

            <div>
              <Badge className="bg-blue-600 text-white mb-3">Step 2</Badge>
              <h3 className="font-semibold text-gray-900 mb-2">Request Integration Support</h3>
              <p className="text-sm text-gray-600 mb-2">
                Contact the base44 team through the feedback button and request:
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
                <p className="font-mono text-gray-800">
                  "Please enable push notification integration for my app. I need automated notifications 
                  for the ScheduleEntry table based on the alarm_offset_mins field."
                </p>
              </div>
            </div>

            <div>
              <Badge className="bg-blue-600 text-white mb-3">Step 3</Badge>
              <h3 className="font-semibold text-gray-900 mb-2">Workflow Logic (For Backend Team)</h3>
              <p className="text-sm text-gray-600 mb-3">
                Share this workflow specification with the base44 team:
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Trigger:</p>
                  <p className="text-sm text-gray-600">Run every 1 minute</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Condition:</p>
                  <p className="text-sm text-gray-600">Find all ScheduleEntry records where:</p>
                  <ul className="text-sm text-gray-600 ml-4 mt-1 list-disc space-y-1">
                    <li>alarm_enabled = TRUE</li>
                    <li>alarm_sent = FALSE</li>
                    <li>Current time ≥ (scheduled_time - alarm_offset_mins)</li>
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Actions:</p>
                  <ul className="text-sm text-gray-600 ml-4 mt-1 list-disc space-y-1">
                    <li>Send push notification to technician_ref user</li>
                    <li>Message: "Job Reminder: [job_title] starts in [alarm_offset_mins] minutes at [address]"</li>
                    <li>Update record: Set alarm_sent = TRUE</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current Workaround */}
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-900">
              <AlertCircle className="w-5 h-5" />
              Temporary Workaround
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-orange-800">
            <p>
              Until backend notifications are enabled, users must manually check the Schedule page 
              for upcoming jobs. The data structure is ready and will work automatically once 
              the backend integration is configured.
            </p>
          </CardContent>
        </Card>

        {/* Testing Checklist */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Testing Checklist (After Setup)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1" />
                <span className="text-sm text-gray-700">
                  Create a test ScheduleEntry with alarm_enabled = true
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1" />
                <span className="text-sm text-gray-700">
                  Set scheduled_time to 5 minutes in the future
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1" />
                <span className="text-sm text-gray-700">
                  Verify notification arrives at the correct time
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1" />
                <span className="text-sm text-gray-700">
                  Confirm alarm_sent field is updated to true
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="mt-1" />
                <span className="text-sm text-gray-700">
                  Test with alarm disabled (should not send notification)
                </span>
              </label>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}