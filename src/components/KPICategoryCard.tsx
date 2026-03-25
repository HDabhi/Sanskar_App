import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
  TextInput,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { FirestoreQuestion } from '../services/firestoreService';

interface Answer {
  score: number | null;
  comment: string;
  observation: string;
}

interface KPICategoryCardProps {
  title: string;
  emoji: string;
  questions: FirestoreQuestion[];
  onDataChange: (categoryTitle: string, answers: Record<number, Answer>) => void;
  initialData?: Record<number, Answer>;
}

export const KPICategoryCard: React.FC<KPICategoryCardProps> = ({
  title,
  emoji,
  questions,
  onDataChange,
  initialData = {},
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [answers, setAnswers] = useState<Record<number, Answer>>(initialData);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(
      LayoutAnimation.Presets.easeInEaseOut
    );
    setIsExpanded(!isExpanded);
  };

  const handleQuestionChange = (
    questionIndex: number,
    score: number | null,
    comment: string,
    observation: string,
  ) => {
    const updatedAnswers = { ...answers };
    updatedAnswers[questionIndex] = { score, comment, observation };
    setAnswers(updatedAnswers);
    onDataChange(title, updatedAnswers);
  };

  const calculateCategoryScore = () => {
    return Object.values(answers).reduce((sum, ans) => {
      return sum + (ans.score || 0);
    }, 0);
  };

  const maxScore = questions.reduce((sum, q) => {
    const values: number[] = [];

    if (q.scoringType === 'Yes_No') {
      if (typeof q.scoreYes === 'number') values.push(q.scoreYes);
      if (typeof q.scoreNo === 'number') values.push(q.scoreNo);
    } else if (q.scoringType === 'Rating_3') {
      if (typeof q.scoreOption1 === 'number') values.push(q.scoreOption1);
      if (typeof q.scoreOption2 === 'number') values.push(q.scoreOption2);
      if (typeof q.scoreOption3 === 'number') values.push(q.scoreOption3);
    } else {
      if (typeof q.scoreNever === 'number') values.push(q.scoreNever);
      if (typeof q.scoreSometimes === 'number') values.push(q.scoreSometimes);
      if (typeof q.scoreAlways === 'number') values.push(q.scoreAlways);
    }

    const fallbackMax = 10;
    const derivedMax =
      values.length > 0 ? Math.max(...values) : fallbackMax;

    const questionMax =
      typeof q.maxScore === 'number' ? q.maxScore : derivedMax;

    return sum + questionMax;
  }, 0);
  const currentScore = calculateCategoryScore();

  return (
    <View style={styles.card}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.emoji}>{emoji}</Text>
          <View style={styles.titleSection}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.questionCount}>
              {Object.keys(answers).length} / {questions.length} answered
            </Text>
          </View>
        </View>

        <View style={styles.scoreSection}>
          {/* <View style={styles.scoreBox}>
            <Text style={styles.scoreText}>{currentScore}</Text>
            <Text style={styles.scoreMax}>/{maxScore}</Text>
          </View> */}
          <MaterialIcons
            name={isExpanded ? 'expand-less' : 'expand-more'}
            size={24}
            color={COLORS.primary}
            style={styles.expandIcon}
          />
        </View>
      </TouchableOpacity>

      {/* Content - Expanded */}
      {isExpanded && (
        <View style={styles.content}>
          {questions.map((question, index) => (
            <KPIQuestion
              key={index}
              questionIndex={index}
              question={question}
              answer={answers[index] || { score: null, comment: '', observation: '' }}
              onChange={(score, comment, observation) =>
                handleQuestionChange(index, score, comment, observation)
              }
            />
          ))}
        </View>
      )}
    </View>
  );
};

interface KPIQuestionProps {
  questionIndex: number;
  question: FirestoreQuestion;
  answer: Answer;
  onChange: (score: number | null, comment: string, observation: string) => void;
}

const KPIQuestion: React.FC<KPIQuestionProps> = ({
  questionIndex,
  question,
  answer,
  onChange,
}) => {
  const scoringType = question.scoringType || 'Never_Sometimes_Always';

  const options =
    scoringType === 'Yes_No'
      ? [
          {
            key: 'yes',
            label: 'Yes',
            value:
              typeof question.scoreYes === 'number' ? question.scoreYes : 10,
          },
          {
            key: 'no',
            label: 'No',
            value:
              typeof question.scoreNo === 'number' ? question.scoreNo : 0,
          },
        ]
      : scoringType === 'Rating_3'
      ? [
          {
            key: 'opt1',
            label: question.option1Label || 'Option 1',
            value:
              typeof question.scoreOption1 === 'number'
                ? question.scoreOption1
                : 0,
          },
          {
            key: 'opt2',
            label: question.option2Label || 'Option 2',
            value:
              typeof question.scoreOption2 === 'number'
                ? question.scoreOption2
                : 5,
          },
          {
            key: 'opt3',
            label: question.option3Label || 'Option 3',
            value:
              typeof question.scoreOption3 === 'number'
                ? question.scoreOption3
                : 10,
          },
        ]
      : [
          {
            key: 'never',
            label: 'Not Done',
            value:
              typeof question.scoreNever === 'number'
                ? question.scoreNever
                : 0,
          },
          {
            key: 'sometimes',
            label: 'By Reminder',
            value:
              typeof question.scoreSometimes === 'number'
                ? question.scoreSometimes
                : 5,
          },
          {
            key: 'always',
            label: 'By Self',
            value:
              typeof question.scoreAlways === 'number'
                ? question.scoreAlways
                : 10,
          },
        ];

  return (
    <View style={styles.questionContainer}>
      <Text style={styles.questionText}>
        {questionIndex + 1}. {question.text}
      </Text>

      {/* Toggle Buttons */}
      <View style={styles.buttonRow}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[
              styles.toggleButton,
              answer.score === option.value && styles.toggleButtonActive,
            ]}
            onPress={() =>
              onChange(option.value, answer.comment, answer.observation)
            }
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.toggleButtonText,
                answer.score === option.value && styles.toggleButtonTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Comments */}
      <View style={styles.inputSection}>
        <Text style={styles.inputLabel}>Comment</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Write comment..."
          placeholderTextColor={COLORS.textLight}
          value={answer.comment}
          onChangeText={(text) => onChange(answer.score, text, answer.observation)}
          multiline
        />

        {/* <Text style={[styles.inputLabel, { marginTop: 10 }]}>Observation</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Write observation..."
          placeholderTextColor={COLORS.textLight}
          value={answer.observation}
          onChangeText={(text) => onChange(answer.score, answer.comment, text)}
          multiline
        /> */}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emoji: {
    fontSize: 28,
    marginRight: 12,
  },
  titleSection: {
    flex: 1,
  },
  title: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  questionCount: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 4,
  },
  scoreSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  scoreBox: {
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  scoreText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
    fontFamily: 'Poppins',
  },
  scoreMax: {
    color: COLORS.white,
    fontSize: 11,
    fontFamily: 'Poppins',
  },
  expandIcon: {
    marginLeft: 4,
  },
  content: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  questionContainer: {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  questionText: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.text,
    marginBottom: 12,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginHorizontal: 4,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toggleButtonText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
  },
  toggleButtonTextActive: {
    color: COLORS.white,
  },
  inputSection: {
    marginTop: 12,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    fontWeight: '600',
    marginBottom: 6,
  },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    minHeight: 44,
    textAlignVertical: 'top',
  },
});
