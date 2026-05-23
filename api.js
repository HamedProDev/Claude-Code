async function askAI() {

    const prompt = document.getElementById("prompt").value;
    const responseDiv = document.getElementById("response");

    responseDiv.innerHTML = "Loading...";

    try {

        const response = await fetch(
            "https://api.openai.com/v1/chat/completions",
            {
                method:"POST",
                headers:{
                    "Content-Type":"application/json",
                    "Authorization":"Bearer YOUR_API_KEY"
                },
                body:JSON.stringify({
                    model:"gpt-4.1-mini",
                    messages:[
                        {
                            role:"user",
                            content:prompt
                        }
                    ]
                })
            }
        );

        const data = await response.json();

        responseDiv.innerHTML =
            data.choices[0].message.content;

    } catch(error){
        responseDiv.innerHTML =
            "Error: " + error.message;
    }
}
