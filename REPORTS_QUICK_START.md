# Reports Feature - Quick Start Guide

## What Was Added

A complete **Reports and Analytics Feature** that displays daily Sanskar assessment scores as visual charts and detailed breakdowns for parents.

## Where to Find It

### 1. **New "Reports" Tab** (Bottom Navigation)
- Appears after "Sanskar" tab
- Icon: 📊 bar chart
- Shows all historical reports with trends

### 2. **Recent Reports Card** (On Sanskar Screen)
- Appears at top of Sanskar assessment screen
- Shows latest score and percentage
- Click to navigate to full Reports view

### 3. **Reports Screen**
New dedicated screen with:
- 7-day trend visualization (bar chart)
- Latest report statistics
- Category-wise breakdown with progress bars
- Complete list of all reports
- Refresh button (FAB)

## How It Works

### Data Flow
```
Parent submits Sanskar assessment 
    ↓
Score saved to Firestore (parents/{userId}/sanskarDailyReports)
    ↓
ReportsScreen fetches and displays reports
    ↓
Shows charts, trends, and breakdowns
```

### Firestore Location
```
Firestore Console:
Collections → parents → [parentId] → sanskarDailyReports
```

Example document: `2024-03-03_sanskar_main_1`
- Contains: date, scores, category breakdown, timestamps

## Features

✅ **Score Trends** - Visual bar chart of last 7 days
✅ **Statistics** - Total score, max score, percentage
✅ **Category Breakdown** - Individual scores per category with progress bars
✅ **Report History** - Complete list of all reports
✅ **Color Coding** - Green (80%+), Yellow (60-79%), Red (<60%)
✅ **Loading States** - Proper spinners and empty states
✅ **Error Handling** - Graceful error messages
✅ **Responsive** - Works on all screen sizes
✅ **Real-time** - Instantly shows new reports after submission

## Component Structure

```
ReportsScreen
├── AppHeader
├── Empty State (if no reports)
├── Score Trend Section
│   └── Bar chart (last 7 days)
├── Statistics Card
│   ├── Total Score
│   ├── Max Score
│   └── Percentage
├── Category Breakdown
│   ├── Category 1 (progress bar)
│   ├── Category 2 (progress bar)
│   └── ...
├── Reports List
│   ├── Report Card 1
│   ├── Report Card 2
│   └── ...
└── Refresh Button (FAB)

SanskarScreen Enhancement
├── Recent Reports Card (clickable) [NEW]
├── Progress Bar
├── KPI Categories
└── Save Button
```

## Service Functions

### Available in `firestoreService.ts`:

```typescript
// Get all reports for a parent
getDailySanskarReports(parentId: string): Promise<DailySanskarReport[]>

// Get recent reports (default 30 days)
getRecentSanskarReports(parentId: string, days: number = 30): Promise<DailySanskarReport[]>

// Get specific day's report
getDailySanskarReportForDate(parentId: string, dateKey: string): Promise<DailySanskarReport | null>

// Save new report (already existed)
saveDailySanskarReport(parentId: string, dateKey: string, payload: Omit<...>): Promise<void>
```

## UI Elements

### Report Card (in list)
- Shows date
- Displays score percentage in colored badge
- Shows score (e.g., 78/100)
- Progress bar visualization
- Clickable to view full details

### Statistics Card
- Three statistics displayed side-by-side
- Total Score | Max Score | Percentage
- Primary color accent

### Trend Chart
- 7 bars representing last 7 days
- Height represents percentage (0-100%)
- Shows score value above/on bar
- Date labels below bars

### Category Breakdown
- List of all categories assessed
- Progress bar per category
- Score breakdown (e.g., 16/20)
- Percentage for each category

## Styling Details

- **Colors**: Uses existing COLORS theme
- **Typography**: Consistent TYPOGRAPHY styles
- **Shadows**: All cards have subtle shadows for depth
- **Spacing**: 16px consistent padding throughout
- **Borders**: 12px border radius on all containers
- **Icons**: Material Icons used throughout (MaterialIcons)

## Testing the Feature

### To Test Locally:

1. **Submit a Sanskar Assessment**
   - Go to Sanskar tab
   - Fill in all questions
   - Click "Save Report"
   - You'll see success alert

2. **View Reports**
   - Click "Reports" tab
   - See trend chart of last 7 days
   - See latest report statistics
   - See all reports in list
   - Click on any report to highlight it

3. **See Quick Stats**
   - Go back to Sanskar tab
   - See "Your Recent Reports" card at top
   - Click to navigate to Reports screen

### To Test Multiple Days:

1. Modify date in SanskarScreen temporarily:
   ```typescript
   // Change getCurrentDateKey() to return different dates
   return `2024-03-01`; // or any other date
   ```

2. Submit multiple assessments with different dates

3. View Reports to see trend across multiple days

## Firestore Security

Make sure your Firestore rules allow:
```javascript
match /parents/{userId}/sanskarDailyReports/{document=**} {
  allow read, write: if request.auth.uid == userId;
}
```

## Performance Notes

- Reports are sorted by date (latest first)
- Queries limit to parent's own reports only
- Consider caching if fetching frequently
- All data is read from Firestore (no local storage for reports)

## Future Enhancements

Potential additions:
- [ ] Export reports as PDF
- [ ] Weekly/monthly summaries
- [ ] Comparative analytics (week-over-week)
- [ ] Goal tracking and notifications
- [ ] Insights and recommendations
- [ ] Sharing reports with teachers
- [ ] Advanced charts (line, area, pie)
- [ ] Filtering by date range
- [ ] Search by category
- [ ] Pagination for large datasets

## Troubleshooting

### Reports Not Showing?
1. Check Firestore console - verify documents exist in `parents/{userId}/sanskarDailyReports`
2. Check Firebase Authentication - user must be logged in
3. Check browser console for errors

### Data Not Saving?
1. Verify Firestore write permissions
2. Check network connection
3. Verify parentId is correctly set
4. Check "Save Report" button shows success message

### Charts Not Rendering?
1. Need at least one report to show chart
2. Submit a Sanskar assessment first
3. Chart shows last 7 days, so need reports within that range

## File Structure

```
src/
├── screens/
│   ├── ReportsScreen.tsx (NEW - 500+ lines)
│   ├── SanskarScreen.tsx (UPDATED - added recent reports card)
│   └── ...
├── services/
│   ├── firestoreService.ts (UPDATED - added 3 new functions)
│   └── ...
├── navigation/
│   └── AppNavigator.tsx (UPDATED - added Reports tab)
└── ...

Root:
├── REPORTS_FEATURE_GUIDE.md (NEW)
├── REPORTS_IMPLEMENTATION_EXAMPLES.md (NEW)
└── REPORTS_QUICK_START.md (NEW - this file)
```

## API Documentation

### getDailySanskarReports

```typescript
const reports = await getDailySanskarReports(parentId);
// Returns: DailySanskarReport[]
// Sorted: Latest first (dateKey descending)
// Fields: dateKey, totalScore, maxScore, categoryData, ...
```

### Sample Report Object
```typescript
{
  parentId: "user123",
  dateKey: "2024-03-03",
  mainCategoryId: "sanskar_main_1",
  mainCategoryTitle: "Sanskar",
  totalScore: 78,
  maxScore: 100,
  categoryData: {
    "Category1": { 0: {score: 8, ...}, 1: {score: 7, ...} },
    "Category2": { 0: {score: 9, ...}, 1: {score: 10, ...} }
  },
  createdAt: 1709462400000,
  updatedAt: 1709462400000
}
```

---

**Ready to use!** 🎉 The Reports feature is now fully integrated and ready for parents to track their children's daily Sanskar assessments.
