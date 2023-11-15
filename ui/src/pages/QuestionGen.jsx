import React, { useEffect, useState } from 'react';
import {
  Grid, TextField, Button, SwipeableDrawer, RadioGroup, FormControlLabel,
  Radio, FormLabel, CircularProgress, Paper, Box
} from '@mui/material';

const getCorrectAnswersCount = (questions, answers) => {
  let countCorrect = 0
  for(const question of questions) {
    if(answers[question.question] === question.correct) {
      countCorrect+=1
    }
  }
  return countCorrect
}

const QuestionGen = () => {
  const [isOpen, setOpen] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [answers, setAnswer] = useState({})
  const [formValues, setFormValues] = useState({
    textContent: "",
    questionsCount: 10,
    answersCount: 3,
    minCorrect: 75
  })
  const [questions, setQuestions] = useState([])
  const setFormValue = (e) => setFormValues({ ...formValues, [e.target.id]: e.target.value })
  const setAnswerValue = (e) => setAnswer({ ...answers, [e.target.getAttribute('data-questionid')]: e.target.value })
  
  const startGeneration = () => {
    setOpen(true)
    console.log(formValues);
    getGeneratedQuestions()
  }

  const openDrawer = () => setOpen(true)
  const closeDrawer = () => setOpen(false)

  const totalQuestions = questions?.length
  const totalQuestionsAnswered = Object.keys(answers)?.length
  const totalQuestionsAnsweredCorrectly = getCorrectAnswersCount(questions, answers)
  const percentCorrect = Math.round(totalQuestionsAnsweredCorrectly/totalQuestions*100)
  const passed = formValues.minCorrect <= percentCorrect && totalQuestionsAnswered === totalQuestions
  const failed = formValues.minCorrect > percentCorrect && totalQuestionsAnswered === totalQuestions
  const getGeneratedQuestions = async () => {
    setLoading(true)

    let response
    try {
      const responseRaw = await fetch('/generateQuestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          textContent: formValues.textContent.replace(/[\r\n]/g, ' ').replace(/[^А-Яа-я0-9A-Z.,a-z ]/gi, ''),
          questionsCount: formValues.questionsCount,
          answersCount: formValues.answersCount
        }),
      });
      response = await responseRaw.json();
    } catch (e) {
      response = {
        "questions": [
          {
            "question": "question1",
            "answers": ["ans1", "ans2", "ans3"],
            "correct": "ans4"
          }, {
            "question": "question2",
            "answers": ["ans1", "ans2", "ans3"],
            "correct": "ans4"
          }, {
            "question": "question3",
            "answers": ["ans1", "ans2", "ans3"],
            "correct": "ans4"
          }, {
            "question": "question4",
            "answers": ["ans1", "ans2", "ans3"],
            "correct": "ans4"
          }
        ]
      }
    }

    setQuestions(response.questions)
    setLoading(false)
  }

  return (
    <div className="App">
      <Grid
        container
        spacing={0}
        direction="column"
        alignItems="center"
        justifyContent="center"
        sx={{ minHeight: '100vh', width: '100%' }}
      >
        <Grid item sm={10}>
          <Grid container xs="12" spacing="1rem">
            <Grid item xs={12} sm={12}>
              <TextField id="textContent" label="Контент" variant="filled"
                multiline
                fullWidth
                value={formValues.textContent}
                onChange={setFormValue}
                rows={10}
                inputProps={{ maxLength: 6000 }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField id="questionsCount" label="Вопросов" variant="filled"
                value={formValues.questionsCount}
                fullWidth
                onChange={setFormValue}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField id="answersCount" label="Вариантов" variant="filled"
                value={formValues.answersCount}
                fullWidth
                onChange={setFormValue}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField id="minCorrect" label="Минимум правильно, %" variant="filled"
                value={formValues.minCorrect}
                fullWidth
                onChange={setFormValue}
              />
            </Grid>
            <Grid item xs={12} sm={12}>
              <Button variant="contained" size="large" onClick={startGeneration}>Создать опрос</Button>
            </Grid>
          </Grid>
        </Grid>


        <SwipeableDrawer
          open={isOpen}
          onClose={closeDrawer}
          onOpen={openDrawer}
        >
          <div style={{ width: '100%', minWidth: 1000 }}>
            {isLoading ?
              <Grid container
                spacing={0}
                direction="column"
                alignItems="center"
                justifyContent="center"
                sx={{ minHeight: '100vh', width: '100%' }}
              >
                <Grid item>
                  <CircularProgress
                    size={100}
                    thickness={4}
                  />
                </Grid>
              </Grid>
              : <Box sx={{ width: '100%' }}>
                <Grid container xs="12" spacing={2} sx={{ p: '1rem' }}>
                  <Grid item xs={12}>
                    <Paper sx={{ transition: 'all .2s', p: '1rem', backgroundColor: passed ? 'lightgreen' : (failed ? 'lightcoral':'#fefefe'), textAlign: 'center' }}>
                     Отвечено: {totalQuestionsAnswered}/{totalQuestions} {!failed && passed ? 'PASSED' : ''} {!passed && failed ? 'FAILED' : '' }
                    </Paper>
                  </Grid>

                  {questions?.length ? questions.map(question => {
                    const answers = [...question.answers, question.correct]
                    return <Grid item xs={6} sm={6}>
                      <Paper sx={{ p: '1rem', "&:hover": {backgroundColor: '#eee'}}}>
                        <Box sx={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{question.question}</Box>
                        <RadioGroup
                          aria-labelledby="demo-error-radios"
                          name="quiz"
                        >
                          {answers.map(answer =>
                            <FormControlLabel
                              value={answer}
                              control={<Radio inputProps={{"data-questionid":question.question}} />}
                              label={answer}
                              onChange={setAnswerValue}
                            />)}
                        </RadioGroup>
                      </Paper>
                    </Grid>
                  }) : ''}
                </Grid>


              </Box>

            }
          </div>
        </SwipeableDrawer>
      </Grid>

    </div>
  );
}
export default QuestionGen;
