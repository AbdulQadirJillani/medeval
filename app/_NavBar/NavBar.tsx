"use client"

import Logo from "./Logo"
import SideBar from "./SideBar"
import Menu from "./Menu"
import { useState } from "react"
import Toggle from "./Toggle"

const NavBar = () => {
  const [toggle, setToggle] = useState<boolean>(false)
  const [open, setOpen] = useState<boolean>(false)
  return (
    <nav className="relative py-3 px-3 shadow-lg shadow-accent z-50">
      <div className="w-[90%] mx-auto flex justify-between items-center">
        <div className="flex gap-3">
          <SideBar open={open} setOpen={setOpen} toggle={toggle} setToggle={setToggle} />
          <Logo />
        </div>
        {/* Seven items only fit from xl (1280px) with tighter spacing; full spacing from 2xl.
            Below xl they live in the SideBar. Measured: 979px needed at xl, 1171px at 2xl. */}
        <Menu className="hidden xl:flex xl:gap-1 2xl:gap-5 xl:items-center" setOpen={setOpen} />
        <div className="hidden md:flex gap-3 text-lg items-center">
          <Toggle toggle={toggle} setToggle={setToggle} />
        </div>
      </div>
    </nav>
  )
}

export default NavBar