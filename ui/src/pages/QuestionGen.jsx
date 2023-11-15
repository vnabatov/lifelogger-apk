import React, { useEffect, useState } from 'react';
import {
  Grid, TextField, Button, SwipeableDrawer, RadioGroup, FormControlLabel,
  Radio, FormLabel, CircularProgress, Divider
} from '@mui/material';

const QuestionGen = () => {
  const [isOpen, setOpen] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [formValues, setFormValues] = useState({
    textContent: "",
    questionsCount: 10,
    answersCount: 3,
    minCorrect: 75
  })
  const [questions, setQuestions] = useState([])
  const setFormValue = (e) => setFormValues({ ...formValues, [e.target.id]: e.target.value })
  const startGeneration = () => {
    setOpen(true)
    console.log(formValues);
    getGeneratedQuestions()
  }

  const openDrawer = () => setOpen(true)
  const closeDrawer = () => setOpen(false)

  const getGeneratedQuestions = async () => {
    setLoading(true)

    let response
    try {
      const responseRaw = await fetch('/generateQuestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body:  JSON.stringify({
          textContent: formValues.textContent,
          questionsCount: formValues.questionsCount,
          answersCount: formValues.answersCount
        }),
      });
      response = await responseRaw.json();
    } catch (e) {
      response = {"questions": [{
        "question":"question1", 
        "answers":["ans1", "ans2", "ans3"], 
        "correct": "ans4"
      }]}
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
          <div style={{ width: '90%', minWidth: 1000 }}>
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
              : <Grid sm={10}>
                <Grid container xs="12" spacing="0">
                  <Grid item xs={12} sm={12}>
                    Тест пройдён на Х %
                  </Grid>
                </Grid>

                <Grid container xs="12" spacing="0">
                  {questions?.length ? questions.map(question=> {
                  const answers = [...question.answers, question.correct]
                  console.log(answers)
                 return <Grid item xs={6} sm={6} sx={{ mb: 5 }}>
                    <FormLabel id="demo-error-radios">{question.question}</FormLabel>
                    <RadioGroup
                      aria-labelledby="demo-error-radios"
                      name="quiz"
                    >
                      {answers.map(answer=> 
                         <FormControlLabel value={answer} control={<Radio />} label={answer} />)}
                    </RadioGroup>
                  </Grid> }): '' }
                 

                </Grid>

              </Grid>}
          </div>
        </SwipeableDrawer>
      </Grid>

    </div>
  );
}
export default QuestionGen;
