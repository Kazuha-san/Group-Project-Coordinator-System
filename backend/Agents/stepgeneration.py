# from dotenv import load_dotenv
# load_dotenv()
# import os

# from langchain_groq import ChatGroq
# from langchain.tools import tool
# from langchain.agents import create_agent 
# from langchain_core.prompts import ChatPromptTemplate
# from langchain_core.output_parsers import JsonOutputParser
# from langgraph.checkpoint.memory import InMemorySaver

# load_dotenv()


# llm = ChatGroq(
#     groq_api_key=os.getenv("GROQ_API_KEY"),
#     model="llama-3.3-70b-versatile"
# )


# while True:
#     query = input("User: ")
    
#     res = agent.invoke({
#         "messages": [
#             {"role": "user", "content": query}]},
#             {"configurable":{"thread_id":1416}}
        
#     )
    
#     print(res["messages"][-1].content)
# from dotenv import load_dotenv
# import os

# from langchain_groq import ChatGroq
# from langgraph.graph import StateGraph, END
# from typing import TypedDict


# load_dotenv()



# llm = ChatGroq(
#     groq_api_key=os.getenv("GROQ_API_KEY"),
#     model="openai/gpt-oss-20b"
# )



# class ProjectState(TypedDict):
#     project: str
#     steps: str



# def generate_steps(state: ProjectState):

#     prompt = f"""
#     You are a project planning AI.

#     Generate:
#     1. Project phases
#     2. Detailed implementation steps
#     3. Team member responsibilities
#     4. Timeline

#     Project:
#     {state['project']}
#     """

#     response = llm.invoke(prompt)

#     return {
#         "steps": response.content
#     }



# graph = StateGraph(ProjectState)

# graph.add_node("StepGenerator", generate_steps)

# graph.set_entry_point("StepGenerator")

# graph.add_edge("StepGenerator", END)

# app = graph.compile()


# project_name = input("Enter your project name: ")
# project_description = input("Enter your project description: ")
# result = app.invoke({
#     "project": project_name + ":" + project_description
# })

# print(result["steps"])

# from dotenv import load_dotenv
# import os

# from langchain_google_genai import ChatGoogleGenerativeAI
# from langgraph.graph import StateGraph, END
# from typing import TypedDict

# # Load environment variables
# load_dotenv()

# # Gemini LLM
# llm = ChatGoogleGenerativeAI(
#     model="gemini-2.5-flash",
#     google_api_key=os.getenv("GOOGLE_API_KEY"),
#     temperature=0.7
# )

# # State Schema
# class ProjectState(TypedDict):
#     project: str
#     steps: str

# # Node Function
# def generate_steps(state: ProjectState):

#     prompt = f"""
#     You are a project planning AI.

#     Generate:
#     1. Project phases
#     2. Detailed implementation steps
#     3. Team member responsibilities
#     4. Timeline

#     Project:
#     {state['project']}
#     """

#     response = llm.invoke(prompt)

#     return {
#         "steps": response.content
#     }

# # Create Graph
# graph = StateGraph(ProjectState)

# graph.add_node("StepGenerator", generate_steps)

# graph.set_entry_point("StepGenerator")

# graph.add_edge("StepGenerator", END)

# # Compile Graph
# app = graph.compile()

# # User Input
# project_name = input("Enter your project name: ")
# project_description = input("Enter your project description: ")

# # Run Workflow
# result = app.invoke({
#     "project": project_name + ": " + project_description
# })

# # Print Result
# print("\nGenerated Project Plan:\n")
# print(result["steps"])


from dotenv import load_dotenv
import os
from typing import TypedDict

from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import StateGraph, END


load_dotenv()


llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=os.getenv("GOOGLE_API_KEY"),
    temperature=0.7
)


class ProjectState(TypedDict, total=False):
    project_name: str
    project_description: str
    steps: str


def generate_steps(state: ProjectState):
    prompt = f"""
You are a project planning AI.

Generate:
1. Project phases
2. Detailed implementation steps
3. Team member responsibilities
4. Timeline
5. 3-5 specific actionable next steps for today

Project Name:
{state["project_name"]}

Project Description:
{state["project_description"]}
"""

    response = llm.invoke(prompt)

    return {
        "steps": response.content
    }


graph = StateGraph(ProjectState)

graph.add_node("StepGenerator", generate_steps)
graph.set_entry_point("StepGenerator")
graph.add_edge("StepGenerator", END)

agent_app = graph.compile()


def main():
    if not os.getenv("GOOGLE_API_KEY"):
        print("Error: GOOGLE_API_KEY is missing. Add it to your .env file.")
        return

    project_name = input("Enter project name: ")
    project_description = input("Enter project description: ")

    result = agent_app.invoke({
        "project_name": project_name,
        "project_description": project_description
    })

    print("\nGenerated Project Plan:\n")
    print(result["steps"])


if __name__ == "__main__":
    main()