
// Temporary questions for testing.
// To be connected with backend and database in the future. 

const questions = [
    {
        id: 1,
        type: "multiple-choice",
        question: "What is the capital of Japan?",
        answers: ["Seoul", "Tokyo", "Beijing", "Bangkok"],
        correctAnswer: 1,
        timeLimit: 30
    },
    {
        id: 2,
        type: "true-false",
        question: "The Earth revolves around the Sun.",
        answers: ["True", "False"],
        correctAnswer: 0,
        timeLimit: 20
    },
    {
        id: 3,
        type: "multiple-choice",
        question: "Which language runs in a web browser?",
        answers: ["Java", "C++", "JavaScript", "Python"],
        correctAnswer: 2,
        timeLimit: 30
    }
];

const bonusQuestions = [
    {
        id: "bonus-1",
        type: "multiple-choice",
        question: "Which planet is known as the Red Planet?",
        answers: ["Venus", "Mars", "Jupiter", "Saturn"],
        correctAnswer: 1,
        timeLimit: 20
    },
    {
        id: "bonus-2",
        type: "multiple-choice",
        question: "Which animal is the largest mammal in the world?",
        answers: ["Elephant", "Giraffe", "Blue Whale", "Shark"],
        correctAnswer: 2,
        timeLimit: 20
    }
];
