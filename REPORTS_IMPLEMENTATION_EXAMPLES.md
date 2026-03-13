# Reports Feature - Implementation Examples

## Firestore Data Structure

### Example: Daily Report Document
Location: `parents/{parentId}/sanskarDailyReports/{dateKey}_{mainCategoryId}`

```json
{
  "parentId": "user123",
  "dateKey": "2024-03-03",
  "mainCategoryId": "sanskar_main_1",
  "mainCategoryTitle": "Sanskar",
  "totalScore": 78,
  "maxScore": 100,
  "categoryData": {
    "Honesty": {
      "0": {
        "score": 8,
        "comment": "Child was truthful today",
        "observation": "Admitted mistake without hesitation"
      },
      "1": {
        "score": 7,
        "comment": "Generally honest",
        "observation": "One small white lie"
      }
    },
    "Respect": {
      "0": {
        "score": 9,
        "comment": "Excellent behavior",
        "observation": "Greeted elders respectfully"
      },
      "1": {
        "score": 10,
        "comment": "Perfect respect shown",
        "observation": "Listened attentively to parents"
      }
    },
    "Discipline": {
      "0": {
        "score": 8,
        "comment": "Followed routine well",
        "observation": "Completed homework on time"
      },
      "1": {
        "score": 8,
        "comment": "Good discipline",
        "observation": "Bedtime compliance good"
      }
    }
  },
  "createdAt": 1709462400000,
  "updatedAt": 1709462400000
}
```

## Code Examples

### Fetching Reports in a Component

```typescript
import { getDailySanskarReports } from '../services/firestoreService';

const fetchAndDisplayReports = async (parentId: string) => {
  try {
    const reports = await getDailySanskarReports(parentId);
    
    // Reports are sorted by date (latest first)
    console.log('Total reports:', reports.length);
    console.log('Latest report:', reports[0]);
    
    // Calculate average score
    const avgScore = reports.reduce((sum, r) => sum + r.totalScore, 0) / reports.length;
    console.log('Average score:', avgScore);
    
  } catch (error) {
    console.error('Error fetching reports:', error);
  }
};
```

### Calculating Category Scores

```typescript
const calculateCategoryScore = (
  categoryData: Record<string, any>,
  categoryName: string
): { score: number; max: number; percentage: number } => {
  const answers = categoryData[categoryName] || {};
  
  let totalScore = 0;
  let questionCount = 0;
  
  Object.values(answers).forEach((answer: any) => {
    if (answer && typeof answer === 'object') {
      totalScore += answer.score || 0;
      questionCount++;
    }
  });
  
  const maxScore = questionCount * 10; // Assuming 10 points max per question
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  
  return { score: totalScore, max: maxScore, percentage };
};
```

### Filtering Reports by Date Range

```typescript
const filterReportsByDateRange = (
  reports: DailySanskarReport[],
  startDate: Date,
  endDate: Date
): DailySanskarReport[] => {
  return reports.filter(report => {
    const reportDate = new Date(report.dateKey + 'T00:00:00');
    return reportDate >= startDate && reportDate <= endDate;
  });
};
```

### Getting Trend Data (Last 30 Days)

```typescript
const getTrendData = (reports: DailySanskarReport[], days: number = 30) => {
  const recentReports = reports.slice(0, days).reverse(); // Latest 30, in chronological order
  
  return {
    dates: recentReports.map(r => r.dateKey),
    scores: recentReports.map(r => 
      Math.round((r.totalScore / r.maxScore) * 100)
    ),
    averageScore: Math.round(
      recentReports.reduce((sum, r) => sum + r.totalScore, 0) / 
      recentReports.reduce((sum, r) => sum + r.maxScore, 1)
    ),
  };
};
```

## UI Implementation Examples

### ReportsScreen - Chart Section
```tsx
{chartData.labels.length > 0 && (
  <View style={styles.chartSection}>
    <Text style={styles.sectionTitle}>📊 Score Trend (Last 7 Days)</Text>
    <View style={styles.trendContainer}>
      {chartData.labels.map((label, index) => {
        const score = chartData.datasets[0].data[index];
        return (
          <View key={index} style={styles.trendBar}>
            <View style={[styles.trendBarFill, { height: (score / 100) * 150 }]} />
            <Text style={styles.trendBarLabel}>{label}</Text>
            <Text style={styles.trendBarScore}>{score}%</Text>
          </View>
        );
      })}
    </View>
  </View>
)}
```

### SanskarScreen - Recent Reports Card
```tsx
{recentReports.length > 0 && (
  <TouchableOpacity
    style={styles.recentReportsSection}
    onPress={() => navigation.navigate('Reports')}
    activeOpacity={0.8}
  >
    <View style={styles.recentReportsHeader}>
      <Text style={styles.recentReportsTitle}>📊 Your Recent Reports</Text>
      <MaterialIcons name="chevron-right" size={20} color={COLORS.primary} />
    </View>
    <Text style={styles.recentReportsSubtext}>
      Latest: {recentReports[0].totalScore}/{recentReports[0].maxScore} 
      ({Math.round((recentReports[0].totalScore / recentReports[0].maxScore) * 100)}%)
    </Text>
  </TouchableOpacity>
)}
```

## Navigation Examples

### Navigate to Reports from Any Screen
```typescript
import { useNavigation } from '@react-navigation/native';

const MyScreen = () => {
  const navigation = useNavigation<any>();
  
  const handleViewReports = () => {
    navigation.navigate('Reports');
  };
  
  return (
    <TouchableOpacity onPress={handleViewReports}>
      <Text>View Reports</Text>
    </TouchableOpacity>
  );
};
```

## API Response Examples

### getDailySanskarReports Response
```typescript
[
  {
    parentId: "user123",
    dateKey: "2024-03-03",
    mainCategoryId: "sanskar_1",
    mainCategoryTitle: "Sanskar",
    totalScore: 78,
    maxScore: 100,
    categoryData: { ... },
    createdAt: 1709462400000,
    updatedAt: 1709462400000
  },
  {
    parentId: "user123",
    dateKey: "2024-03-02",
    mainCategoryId: "sanskar_1",
    mainCategoryTitle: "Sanskar",
    totalScore: 82,
    maxScore: 100,
    categoryData: { ... },
    createdAt: 1709376000000,
    updatedAt: 1709376000000
  },
  // ... more reports
]
```

## Testing Queries

### Firestore Console Query
To manually check reports in Firestore Console:
1. Navigate to: `Firestore → Collections → parents → [parentId] → sanskarDailyReports`
2. You'll see documents named like: `2024-03-03_sanskar_main_1`
3. Click on a document to view its data structure
4. Filter by `dateKey` to find reports from specific dates

## Performance Considerations

- Reports are sorted by `dateKey` in descending order at query time
- Limit queries using `.slice()` for pagination (not implemented yet)
- Consider creating compound indexes if filtering by multiple fields
- Cache reports in state to reduce repeated Firestore calls

## Error Handling

```typescript
try {
  const reports = await getDailySanskarReports(parentId);
  if (reports.length === 0) {
    // Show empty state
  }
} catch (error) {
  if (error.code === 'permission-denied') {
    // User doesn't have access to this parent's reports
  } else {
    // Generic error - show alert
  }
}
```
