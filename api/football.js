export default async function handler(req, res) {

  const API_KEY = "53bdfe878ecf413a826984949b3cc44c"

  const { endpoint } = req.query

  if (!endpoint) {
    res.status(400).json({ error: "Endpoint missing" })
    return
  }

  try {

    const response = await fetch(
      `https://api.football-data.org/v4/${endpoint}`,
      {
        headers: {
          "X-Auth-Token": API_KEY
        }
      }
    )

    const data = await response.json()

    res.status(200).json(data)

  } catch (error) {

    res.status(500).json({
      error: "API error",
      message: error.message
    })

  }

}
